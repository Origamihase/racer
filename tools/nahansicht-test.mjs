// Prüft die Nahansicht des Navis auf Sprünge, ohne Grafik: node tools/nahansicht-test.mjs
// Besitzer, 17.12.2026, am Frankfurter Kreuz: „Die Brücke endet im Nichts. Auch eingezeichnete Straßen ändern ihre
// Form. Kurven werden plötzlich zu Geraden – das sieht seltsam aus“, und 21 km vor der Ausfahrt Hanau: „Straßen
// erscheinen und verschwinden im Navi“.
// 1. Die weiche Linie (roadahead.js LineBlend) an einer gedachten Strecke: Durch einen Bogen bleibt sie genau die der
//    Welt; ändert die Welt ihren Weg 1,5 km voraus um 120 m, gleitet die Linie hinüber (kein Sprung, nach 2 s fast da),
//    die nahen 400 m bleiben dabei genau die der Welt.
// 2. Fahrten mit dem echten NaviScreen (die Leinwand malt nichts) und der Linie von course.preview (course.fill vor
//    jedem Bild wie die Welt): Mainz → Frankfurt (Frankfurter Kreuz, Ausfahrt Frankfurt-Süd), Frankfurt → Hanau (der
//    Zubringer, links taucht die A66 auf), Hanau bis hinter das Dreieck Erlenbruch, Nürnberg → Dettelbach (A3 bei
//    Erlangen) und Erlangen → Veitsbronn (Regnitz). In jedem Bild der Nahansicht:
//    a. Nichts Sichtbares taucht auf einen Schlag auf, verschwindet so oder ändert seine Blende in einem Bild um mehr
//       als ein Viertel: Fahrbahnen, Anlagen der Anschlussstellen, Wasser, Orte, Baustelle, Marken. Sichtbar heißt: im
//       Bild, unter dem Dunst am Horizont und vor dem Schleier am Ende des bekannten Wegs; Marken so deutlich, wie das
//       Navi sie zeichnet. (Die Marke einer Ansage, die Ausfahrt, geht mit ihr, sobald das Auto auf der Ausfahrt ist.)
//    b. Die Linie springt nicht: Feste Stellen der Welt auf der Straße und 300 m daneben bewegen sich von Bild zu Bild
//       höchstens 3 Bildpunkte anders als die Fahrt selbst (der Rahmenwechsel aus den nahen 400 m).
//    c. Jenseits des Endes des bekannten Wegs liegt die Linie unter dem Schleier in der Farbe des Lands (dort lief sie
//       früher nur gerade weiter).
//    d. Jede Querstraße und kreuzende Autobahn einer Anlage blendet an beiden Enden aus, statt rund im Feld zu enden.
//    e. Die Bildzeichen am Straßenrand (Brunnen, Ladesäule, Automat) kommen und gehen ebenso weich wie ihr Punkt: je
//       Marke die Deckkraft ihres Zeichens (navi.pois) von Bild zu Bild, hinter dem Auto und ohne Platz (Audit 10, N2).
//    f. Am eben erreichten Ziel steht kein Brunnenzeichen, solange die Ankunft läuft (Audit 10, N1).
//    g. Der Schleier am Wegende reicht nie an das Auto, auch wo der Weg an seinem Ende zurückläuft (Audit 10, N4).
//       Den Gebotswechsel Fahne → Brunnen fährt er 500, 700 und 1000 m vor dem Ziel (dort lag das Ende nach dem
//       Umplanen in einer Kehre, und der Schleier deckte Marken 500 m voraus von Bild zu Bild mal ganz, mal nicht).
//    Dazu muss jede Art des Einblendens wirklich vorkommen (die nächste Autobahn, Anlagen hinter dem Auto, Ränder).
//    Das Spiel ist angeschlossen wie in main.js (Audit 10, N3): die Baustelle (setWorks, eingerichtet und abgebaut nach
//    den Regeln von game/baustelle.js) und die Folgen BrunnenTV (setEpisodeDone). Jede Fahrt zum Ziel rollt bis zum
//    Halt 2 m hinter dem Zielpunkt, steht, die Folge beginnt; dazu eine Folge unterwegs (Darmstadt → Dreieich, in
//    Langen) und zwei Gebotswechsel, solange das Ziel in der Nahansicht liegt (Fahne → Brunnen in Wiesbaden, Brunnen →
//    Fahne hinter einer Ausfahrt). Jedes davon muss vorkommen.
const G = await import('../src/map/graph.js');
const { places, findPlace } = G;
const { Trip, J } = await import('../src/game/trip.js');
const { NavModel } = await import('../src/map/navroute.js');
const { NaviScreen, FOG_Y, HAZE } = await import('../src/map/navview.js');
const { Warp } = await import('../src/map/warp.js');
const { Course, MapPlanner } = await import('../src/game/course.js');
const shapes = await import('../src/map/shapes.js');
const { sectionWater } = await import('../src/map/crossings.js');
const { setRoadAhead, setWorks, setEpisodeDone, curvePoint, LineBlend, STEP } = await import('../src/map/roadahead.js');
const { squareOf, STOP_AFTER_SPOT } = await import('../src/world/xxl/plan.js');
const { BAU_LEN } = await import('../src/world/baustelle-plan.js');
const { BAUSTELLE, forkBetween } = await import('../src/game/baustelle.js');

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 40) console.log('FEHLER:', msg);
  }
};
const sm = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

// --- 1. Die weiche Linie an einer gedachten Strecke -----------------------------------------------------------------
{
  // gerade, Bogen R 584 m nach rechts (1000 … 1400 m), auslaufend bis 1500 m, gerade; fein integriert (Kurs φ im
  // Uhrzeigersinn ab +z)
  const kap = (sg) => (sg > 1000 && sg < 1400 ? 1 / 584 : sg >= 1400 && sg < 1500 ? (1 / 584) * (1 - (sg - 1400) / 100) : 0);
  const H = 0.5;
  const W = [];
  let ph = 0;
  let X = 0;
  let Z = 0;
  for (let sg = 0; sg <= 9000; sg += H) {
    W.push([X, Z, ph]);
    const pm = ph + kap(sg) * H * 0.5;
    X += Math.sin(pm) * H;
    Z += Math.cos(pm) * H;
    ph += kap(sg) * H;
  }
  const at = (sg) => {
    const i = Math.floor(sg / H);
    const f = sg / H - i;
    const a = W[i];
    const b = W[i + 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  };
  // die Linie der Welt im Rahmen des Autos bei s (x rechts, z voraus); change: ab 1500 m um so viel zur Seite
  const lineAt = (s, n, change = 0) => {
    const [x0, z0, p0] = at(s);
    const L = { n, x: new Float64Array(n), z: new Float64Array(n), psi: p0, end: Infinity };
    for (let i = 0; i < n; i++) {
      const [xi, zi] = at(s + i * STEP);
      const dx = xi - x0;
      const dz = zi - z0;
      L.x[i] = dx * Math.cos(p0) - dz * Math.sin(p0);
      L.z[i] = dx * Math.sin(p0) + dz * Math.cos(p0);
      if (i * STEP > 1500) L.x[i] += change * Math.min(1, (i * STEP - 1500) / 300);
    }
    return L;
  };
  const lb = new LineBlend();
  const trip = {};
  const dt = 1 / 15;
  let s = 0;
  let dev = 0;
  for (let k = 0; k < 600; k++) {
    s += 36 * dt;
    lb.apply(lineAt(s, 241), trip, s, dt);
    dev = Math.max(dev, lb.dev);
  }
  ok(dev === 0, `weiche Linie: im Bogen nicht genau die der Welt (bis ${dev.toFixed(2)} m daneben)`);
  const far = [];
  let near = 0;
  for (let k = 0; k < 60; k++) {
    s += 36 * dt;
    const L = lineAt(s, 241, 120);
    const o = lb.apply(L, trip, s, dt);
    far.push(Math.abs(o.x[220] - L.x[220]));
    for (let i = 0; i * STEP <= 400; i++) near = Math.max(near, Math.hypot(o.x[i] - L.x[i], o.z[i] - L.z[i]));
  }
  const mono = far.every((v, i) => i === 0 || v <= far[i - 1] + 1e-9);
  const step0 = 120 - far[0];
  ok(step0 > 3 && step0 < 18 && mono && far[29] < 6 && far[59] < 1, `weiche Linie: 120 m Änderung 2,2 km voraus gleitet nicht (je Bild noch ${far.slice(0, 31).map((v) => v.toFixed(1)).join(' ')} … ${far[59].toFixed(2)} m)`);
  ok(near === 0, `weiche Linie: die nahen 400 m weichen beim Gleiten um ${near.toFixed(2)} m von der Welt ab`);
  console.log(`  weiche Linie: im Bogen ${dev} m daneben; Änderung um 120 m: erstes Bild ${step0.toFixed(1)} m, nach 2 s noch ${far[29].toFixed(1)} m`);
}

// --- 2. Fahrten mit dem echten Navi ----------------------------------------------------------------------------------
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
  const W = 1024 - 372;
  const H = 640 - 64;
  const course = new Course({ planner: new MapPlanner({ graph: G, shapes, water: sectionWater }) });
  setRoadAhead((trip, s, dMax) => course.preview(trip, s, dMax));

  const POP = 0.25;
  const fogA = (y) => (y <= FOG_Y[0] ? 1 : y >= FOG_Y[1] ? 0 : 1 - sm((y - FOG_Y[0]) / (FOG_Y[1] - FOG_Y[0])));
  const ids = new WeakMap();
  let nid = 0;
  const idOf = (o) => (ids.has(o) ? ids.get(o) : (ids.set(o, ++nid), nid));
  const newRes = () => ({ arrive: 0, swaps: 0, picks: 0, ways: 0, halts: 0, works: 0, bau: 0, frames: 0, items: 0, pops: [], jumps: [], worstPx: 0, hazeFrames: 0, unhazed: [], hazed: 0, turned: 0, near: 0, carHazed: [], strands: 0, ends: 0, badEnds: [], ahead: 0, behind: 0, edge: 0, zoom: 0 });
  const P = [0, 0];
  const o = [0, 0, 0];

  // wie deutlich ein Punkt (d, X) der Szene zu sehen ist: im Bild, unter dem Dunst am Horizont, vor dem am Wegende
  const sightAt = (navi, line, q, cx, d, X) => {
    curvePoint(line, d, X - cx, P);
    const gx = P[0] * q;
    const gz = P[1] * q;
    if (!(gz >= navi.gz0 && gz <= navi.gz1)) return 0;
    navi.cam.project(gx, gz, o);
    if (!(o[2] > 0) || o[0] < 0 || o[0] > W || o[1] > H || o[1] < FOG_Y[0]) return 0;
    return (1 - fogA(o[1])) * (1 - navi.hazeAlpha(gx, gz));
  };
  // dasselbe für einen Linienzug [d, X, …]: der deutlichste seiner Punkte, alle 25 m
  const sightOf = (navi, line, q, cx, pts) => {
    let best = 0;
    const n = pts.length / 2;
    for (let i = 0; i < n && best < 0.999; i++) {
      const d = pts[i * 2];
      const X = pts[i * 2 + 1];
      const k = i + 1 < n ? Math.max(1, Math.ceil(Math.hypot(pts[i * 2 + 2] - d, pts[i * 2 + 3] - X) / 25)) : 1;
      for (let j = 0; j < k; j++) {
        const t = j / k;
        best = Math.max(best, sightAt(navi, line, q, cx, d + (i + 1 < n ? (pts[i * 2 + 2] - d) * t : 0), X + (i + 1 < n ? (pts[i * 2 + 3] - X) * t : 0)));
      }
    }
    return best;
  };
  // alles in der Szene, je Gegenstand ein Schlüssel, der von Bild zu Bild derselbe bleibt
  const itemsOf = (navi, sc, line, q, s) => {
    const out = new Map();
    const put = (key, fade, vis, what) => {
      const e = out.get(key);
      if (e) {
        e.fade = Math.max(e.fade, fade);
        e.vis = Math.max(e.vis, vis);
      } else out.set(key, { fade, vis, what });
    };
    for (const r of sc.roads) {
      // die Autobahn: die Welt zeigt höchstens eine (trip.autobahnView); Anlagen: ihr Strang; sonst der Abschnitt
      const key = r.src ? 'a' + idOf(r.src) : r.sec ? 'r' + idOf(r.sec) : r.kind === 'ab' ? 'ab' : 'x' + r.kind;
      put(key, r.fade ?? 1, sightOf(navi, line, q, sc.carX, r.pts), `${r.kind}${r.over ? ' (Querstraße)' : ''}, ${r.role}, ${Math.round(r.pts[0])} … ${Math.round(r.pts[r.pts.length - 2])} m voraus`);
    }
    for (const w of sc.waters) put('w' + w.key, w.fade ?? 1, sightOf(navi, line, q, sc.carX, w.near), `Wasser ${w.name || w.key}`);
    for (const t of sc.towns) if (t.pts.length >= 4) put('t' + idOf(t.sec), t.fade ?? 1, sightOf(navi, line, q, sc.carX, t.pts), `Ort ${places[t.place]?.name}`);
    for (const w of sc.works || []) put('bau', w.fade ?? 1, sightOf(navi, line, q, sc.carX, w.left), 'Baustelle');
    for (const mk of sc.marks) {
      if (mk.type === 'exit' || !Number.isFinite(mk.X)) continue;
      const f = mk.fade ?? 1;
      const key = 'm' + mk.type + ':' + (mk.key ?? mk.place ?? mk.name ?? Math.round(mk.d + s));
      put(key, f, f > 0 ? (mk.shown ?? 0) / f : 0, `Marke ${mk.type} ${mk.name ?? places[mk.place]?.name ?? mk.key ?? ''}`);
    }
    return out;
  };
  // feste Stellen der Welt auf der Linie (alle 50 m, auf der Straße und 300 m daneben): Lage im Rahmen des Bilds (m)
  const lineSamples = (navi, line, q, s, cx) => {
    const out = new Map();
    const reach = Math.min(navi.gz1 / q, (line.n - 1) * STEP);
    for (let S = Math.ceil(s / 50) * 50; S - s < reach; S += 50) {
      for (const X of [-300, 0, 300]) {
        curvePoint(line, S - s, X - cx, P);
        const x = P[0];
        const z = P[1];
        let vis = 0;
        let px = 0;
        if (z * q >= navi.gz0 && z * q <= navi.gz1) {
          navi.cam.project(x * q, z * q, o);
          if (o[2] > 0 && o[0] >= 0 && o[0] <= W && o[1] <= H && o[1] >= FOG_Y[0]) {
            vis = (1 - fogA(o[1])) * (1 - navi.hazeAlpha(x * q, z * q));
            px = o[2] * q;
          }
        }
        out.set(S * 4 + X / 300 + 1, { S, X, x, z, vis, px });
      }
    }
    return out;
  };
  // Rahmenwechsel vom letzten Bild: die nahen 400 m der Linie (genau die der Welt) bestmöglich aufeinander
  const frameChange = (A, B, s) => {
    let n = 0;
    let ax = 0;
    let az = 0;
    let bx = 0;
    let bz = 0;
    const pairs = [];
    for (const [k, b] of B) {
      const a = A.get(k);
      if (!a || b.X !== 0 || b.S - s > 400) continue;
      pairs.push([a, b]);
      ax += a.x;
      az += a.z;
      bx += b.x;
      bz += b.z;
      n++;
    }
    if (n < 3) return null;
    ax /= n;
    az /= n;
    bx /= n;
    bz /= n;
    let c = 0;
    let sn = 0;
    for (const [a, b] of pairs) {
      c += (a.x - ax) * (b.x - bx) + (a.z - az) * (b.z - bz);
      sn += (a.x - ax) * (b.z - bz) - (a.z - az) * (b.x - bx);
    }
    const l = Math.hypot(c, sn) || 1;
    c /= l;
    sn /= l;
    return { c, sn, tx: bx - (ax * c - az * sn), tz: bz - (ax * sn + az * c) };
  };

  // a. auftauchen, verschwinden, Blende springt (zwischen zwei Bildern: Schlüssel → {fade, vis, what})
  const comparePops = (A, B, zooming, report) => {
    for (const [k, e] of B) {
      const p = A.get(k);
      if (!p && e.fade * e.vis > POP) report(`${e.what} taucht auf einen Schlag auf (Blende ${e.fade.toFixed(2)}, zu sehen ${e.vis.toFixed(2)})`);
      if (p && Math.abs(e.fade - p.fade) > POP && Math.max(e.vis, p.vis) > POP) report(`${e.what}: Blende springt von ${p.fade.toFixed(2)} auf ${e.fade.toFixed(2)}`);
      // eine Marke steht aufrecht im Bild: Wie deutlich das Navi sie zeichnet, ändert sich nie auf einmal (sie
      // gleitet nicht wie ein Stück Boden über den Bildrand, außerhalb des Bilds zeichnet es sie gar nicht) – außer
      // wenn das Navi gerade schnell zoomt (an einer Ausfahrt: dann zieht alles im Bild mit)
      else if (p && k[0] === 'm' && !zooming && Math.abs(e.fade * e.vis - p.fade * p.vis) > POP) report(`${e.what} springt von ${(p.fade * p.vis).toFixed(2)} auf ${(e.fade * e.vis).toFixed(2)} Deckkraft`);
    }
    for (const [k, p] of A) if (!B.has(k) && p.fade * p.vis > POP) report(`${p.what} verschwindet auf einen Schlag (Blende ${p.fade.toFixed(2)}, zu sehen ${p.vis.toFixed(2)})`);
  };
  // … ebenso die Bildzeichen am Straßenrand (navview.js drawPois; das Zeichen steht neben seinem Punkt, dessen Deckkraft
  // mk.shown ist): je Marke (Schlüssel) die Deckkraft des Zeichens, in dem sie mitzählt
  const iconsOf = (navi) => {
    const out = new Map();
    for (const b of navi.pois || []) for (const k of b.keys || [b.key]) out.set(k, Math.max(out.get(k) ?? 0, b.alpha));
    return out;
  };
  const compareIcons = (A, B, zooming, report) => {
    if (zooming) return;
    for (const k of new Set([...A.keys(), ...B.keys()])) {
      const a = A.get(k) ?? 0;
      const b = B.get(k) ?? 0;
      if (Math.abs(a - b) > POP) report(`Bildzeichen ${k} ${!b ? 'verschwindet auf einen Schlag' : !a ? 'taucht auf einen Schlag auf' : 'springt'} (Deckkraft ${a.toFixed(2)} → ${b.toFixed(2)})`);
    }
  };
  // b. die Linie springt nicht (feste Stellen der Welt, nach dem Rahmenwechsel); liefert den größten Sprung (px)
  const compareLine = (A, B, s, report) => {
    const F = frameChange(A, B, s);
    let worst = 0;
    if (!F) return worst;
    for (const [k, b] of B) {
      const a = A.get(k);
      if (!a || Math.min(a.vis, b.vis) < 0.3) continue;
      const px = Math.hypot(b.x - (a.x * F.c - a.z * F.sn + F.tx), b.z - (a.x * F.sn + a.z * F.c + F.tz)) * b.px;
      worst = Math.max(worst, px);
      if (px > 3) report(`die Linie springt ${Math.round(b.S - s)} m voraus${b.X ? `, ${Math.abs(b.X)} m ${b.X < 0 ? 'links' : 'rechts'} daneben,` : ''} um ${px.toFixed(1)} Bildpunkte`);
    }
    return worst;
  };

  // eine Fahrt von from nach to, geprüft zwischen sFrom und sTo (Meter der Fahrt); patch(navi): für die Gegenprobe
  // die Folgen BrunnenTV und die Baustelle wie im Spiel angeschlossen (main.js: setEpisodeDone mit Game.wayDone,
  // setWorks mit game.bau.zone)
  let wayDone = new WeakSet();
  let zone = null;
  setEpisodeDone((sec) => wayDone.has(sec));
  setWorks(() => zone);
  // eine Fahrt von from nach to, geprüft zwischen sFrom und sTo (Meter der Fahrt); opt.patch(navi): für die Gegenprobe;
  // opt.swap: { dist, to } – so weit vor dem Ziel wechselt ein Gebot das Ziel nach to, geprüft wird dann noch 1,5 km;
  // opt.pick: das Ziel wechselt auf den nächsten Ort, dessen Brunnen 400 … 700 m voraus liegt; opt.way: am Brunnen des
  // ersten Orts unterwegs eine Folge. Am Ziel hält der Wagen 2 m hinter dem Zielpunkt (plan.js STOP_AFTER_SPOT), steht,
  // die Folge beginnt (wayDone), dann endet die Fahrt.
  const drive = (from, to, sFrom, sTo, res, opt = {}) => {
    const sp = findPlace(from);
    let s0 = 11;
    const trip = new Trip({ start: places[sp].node, place: sp, rng: () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647) });
    const nav = new NavModel(trip);
    trip.setTarget(findPlace(to));
    const navi = new NaviScreen();
    navi.budget = 0;
    if (opt.patch) opt.patch(navi);
    wayDone = new WeakSet();
    zone = null;
    let nextWork = Math.max(sFrom, 0) + 2000;
    // die Folge: { sec, at (hier steht der Wagen), t (Bilder im Stand), end (am Ziel: danach endet die Fahrt) }
    let halt = null;
    let wayLeft = opt.way ? 1 : 0;
    let swapLeft = opt.swap ? 1 : 0;
    let pickLeft = opt.pick ? 1 : 0;
    const st = { dark: false, nav: { model: nav, bidder: '', bid: '', clockMin: 600, visible: true, visited: {} } };
    let x = J.L0;
    let prev = null;
    const fail = (list, msg) => list.length < 12 && list.push(`${from} → ${to}, ${Math.round(trip.s)} m: ${msg}`);
    for (let i = 0; i < 100000 && trip.s < sTo; i++) {
      const sec = trip.section;
      const skip = trip.s < sFrom - 400;
      let s = trip.s + (skip ? 300 : sec.kind === 'stadt' ? 13 : sec.kind === 'ab' ? 36 : 24) / 15;
      // zur Folge rollt der Wagen langsam an seinen Halt und steht dort
      if (halt) s = Math.min(s, Math.max(trip.s, halt.at), trip.s + 0.4);
      if (sec.kind === 'ab') {
        const f = sec.fork;
        if (f && !f.taken && f.s - s < J.decel - 20) x = trip.planFor(f) === 'exit' ? J.L0 : 5.625;
        else if (s - sec.s0 > J.accel) x = 5.625;
      } else x = J.L0;
      const p0 = trip.profile(s);
      const target = trip.target;
      trip.update(s, Math.min(Math.max(x, p0.xmin), p0.xmax));
      // am Zielpunkt: Halt 2 m dahinter, dort beginnt die Folge (das Navi zeigt die Ankunft)
      if (target >= 0 && trip.target < 0 && !halt) halt = { sec: trip.section, at: trip.section.spotS + STOP_AFTER_SPOT, t: 0, end: true };
      if (trip.target < 0 && !halt) break;
      if (!skip && !halt && trip.target >= 0) {
        // ein Gebot wechselt das Ziel, solange der Zielort in der Nahansicht liegt (Fahne → Brunnen)
        const gd = swapLeft ? trip.guidance() : null;
        if (gd && gd.type === 'arrive' && gd.dist < opt.swap.dist) {
          swapLeft = 0;
          res.swaps++;
          trip.setTarget(findPlace(opt.swap.to));
          sTo = trip.s + 1500;
        }
        // … oder auf einen Ort voraus (hinter einer Ausfahrt), dessen Brunnen schon zu sehen ist (Brunnen → Fahne)
        for (const { path, role } of pickLeft ? trip.paths() : []) {
          if (role === 'ghost') continue;
          const c = path.sections.find((c) => c.kind === 'stadt' && c.place >= 0 && !c.start && c.place !== trip.target && !c.spotDone && squareOf(c) && squareOf(c).s - trip.s > 400 && squareOf(c).s - trip.s < 1500);
          if (!c) continue;
          pickLeft = 0;
          res.picks++;
          trip.setTarget(c.place);
          sTo = trip.s + 2500;
          break;
        }
        // … bzw. eine Folge unterwegs am Brunnen des Orts, durch den der Wagen gerade fährt
        for (const c of wayLeft ? [trip.section] : []) {
          const sq = c.kind === 'stadt' && c.place >= 0 && !c.start && c.place !== trip.target ? squareOf(c) : null;
          if (sq && sq.s - trip.s > 30 && sq.s - trip.s < 200) {
            wayLeft = 0;
            res.ways++;
            halt = { sec: c, at: sq.s, t: 0, end: false };
            break;
          }
        }
      }
      if (halt && trip.s >= halt.at - 0.01) {
        halt.t++;
        res.halts++;
        // eine Sekunde nach dem Halt beginnt die Folge, nach vier Sekunden fährt er weiter bzw. ist die Fahrt zu Ende
        if (halt.t === 15) wayDone.add(halt.sec);
        if (halt.t > 60) {
          if (halt.end) break;
          halt = null;
        }
      }
      // die Baustelle wie game/baustelle.js: BAUSTELLE.ahead voraus auf der Autobahn ohne Gabelung davor und darin,
      // abgebaut BAUSTELLE.tidy hinter ihrem Ende oder sobald der Wagen von der Autobahn fährt
      if (zone && (trip.section.kind !== 'ab' || trip.s - zone.s0 > BAU_LEN + BAUSTELLE.tidy)) zone = null;
      if (!zone && !skip && trip.s > nextWork && trip.section.kind === 'ab') {
        const s0 = trip.s + BAUSTELLE.ahead;
        if (!forkBetween(trip, s0 - BAUSTELLE.room, s0 + BAU_LEN + 60, trip.s)) {
          zone = { s0 };
          nextWork = s0 + BAU_LEN + BAUSTELLE.every[0];
          res.works++;
        } else nextWork = trip.s + 400;
      }
      nav.update(1 / 15);
      course.fill(trip, trip.s, null, 1 / 15);
      if (skip) continue;
      navi.draw(ctxOf({ width: 1024, height: 640 }), 0, 0, W, H, st, 1 / 15);
      const C = navi.lastClose;
      if (navi.closeW < 1 || !C) {
        prev = null;
        continue;
      }
      res.frames++;
      const line = navi.lineBlend.out;
      const q = C.q;
      const items = itemsOf(navi, C.sc, line, q, trip.s);
      const ls = lineSamples(navi, line, q, trip.s, C.sc.carX);
      res.items += items.size;
      const icons = iconsOf(navi);
      // am eben erreichten Ziel kein Brunnenzeichen, solange die Ankunft läuft (dort steckte eben die Fahne; nach der
      // Folge ist dort keine zweite möglich)
      if (halt && halt.end) {
        res.arrive++;
        for (const mk of C.sc.marks) if (mk.type === 'brunnen' && mk.key === 'b' + halt.sec.id && mk.shown > 0.02) fail(res.pops, `am erreichten Ziel steht das Brunnenzeichen (Deckkraft ${mk.shown.toFixed(2)})`);
      }
      if (prev && Math.abs(trip.s - prev.s) < 60) {
        const zooming = Math.abs(Math.log(q / prev.q)) > 0.02;
        if (zooming) res.zoom++;
        comparePops(prev.items, items, zooming, (msg) => fail(res.pops, msg));
        compareIcons(prev.icons, icons, zooming, (msg) => fail(res.pops, msg));
        res.worstPx = Math.max(res.worstPx, compareLine(prev.ls, ls, trip.s, (msg) => fail(res.jumps, msg)));
      }
      // c. jenseits des bekannten Wegs der Schleier
      const known = line.end ?? Infinity;
      if (known < navi.gz1 / q) {
        res.hazeFrames++;
        // (läuft der Weg am Ende zurück zum Auto, dreht der Schleier so, dass das Auto frei bleibt: Die Linie jenseits
        // läuft dann auf das Auto zu, ihr Stück diesseits darf im Dunst schwach zu sehen sein)
        const turned = navi.haze && navi.haze.turned;
        if (turned) res.turned++;
        for (const b of ls.values()) if (b.X === 0 && b.S - trip.s > known + 1 && b.vis > (turned ? 0.1 : 0.02)) fail(res.unhazed, `die Linie ${Math.round(b.S - trip.s)} m voraus liegt jenseits des bekannten Wegs (${Math.round(known)} m) frei (zu sehen ${b.vis.toFixed(2)})`);
      }
      // g. der Schleier am Wegende reicht nie an das Auto (Audit 10, N4; Audit 11, R4-Y1: lief der Weg am Ende zurück,
      // deckte er die ganze Nahansicht)
      if (navi.haze) {
        res.hazed++;
        // (das Ende liegt näher am Auto, als der Verlauf lang ist: der Verlauf ist kürzer, Audit 11 R5-U2)
        if (navi.haze.len < HAZE.len * q - 1e-6) res.near++;
        const a = navi.hazeAlpha(0, 0);
        if (a > 0) fail(res.carHazed, `der Schleier am Wegende (${Math.round(navi.hazeS - trip.s)} m voraus) deckt das Auto (${a.toFixed(2)})`);
      }
      // d. Querstraßen der Anlagen mit weichen Enden; dazu: welche Arten des Einblendens zu sehen waren
      for (const it of C.roads) {
        const r = it.r;
        if (r.over) {
          res.strands++;
          const E = it.ends;
          const soft = r.ends && r.ends[0] > 0 && r.ends[1] > 0 && (!E || (E.stops[0][1] === 0 && E.stops[E.stops.length - 1][1] === 0));
          if (soft) res.ends++;
          else fail(res.badEnds, `Querstraße ${Math.round(r.pts[0])} m voraus endet ohne Blende (${JSON.stringify(r.ends)})`);
        }
      }
      for (const [k, e] of items) {
        if (k === 'bau' && e.vis * e.fade > 0.3) res.bau++;
        if (!(e.fade > 0.05 && e.fade < 0.95 && e.vis > 0.3)) continue;
        if (k === 'ab' && /ahead/.test(e.what)) res.ahead++;
        else if (k[0] === 'a' && / -?\d+ … -\d+ m voraus/.test(e.what)) res.behind++;
        else res.edge++;
      }
      prev = { s: trip.s, items, ls, q, icons };
    }
  };
  const res = newRes();
  for (const [from, to, sFrom, sTo] of [
    ['Mainz', 'Frankfurt am Main', 9000, Infinity],
    ['Frankfurt am Main', 'Hanau', 0, Infinity],
    ['Hanau', 'Wetzlar', 0, 4500],
    ['Nürnberg', 'Dettelbach', 0, Infinity],
    ['Erlangen', 'Veitsbronn', 0, Infinity],
  ]) drive(from, to, sFrom, sTo, res);
  // eine Folge unterwegs (in Langen), danach geht ihr Brunnen; Gebote wechseln das Ziel, solange es in der Nahansicht
  // liegt: Fahne → Brunnen und Brunnen → Fahne
  drive('Darmstadt', 'Dreieich', 6500, Infinity, res, { way: true });
  for (const dist of [500, 700, 1000]) drive('Mainz', 'Wiesbaden', 15000, Infinity, res, { swap: { dist, to: 'Frankfurt am Main' } });
  drive('Hanau', 'Wetzlar', 0, 4500, res, { pick: true });
  // g. auch wo der Weg in einer Schleife dicht neben dem Auto zurückläuft und der Schleier nach einer Verlängerung dort
  // entlangweicht (Audit 11 R5-U2: Abfahrt Darmstadt → Dreieich, das Ende bis 78 m neben dem Auto – der Verlauf war
  // länger als der Abstand, der Schleier deckte das Auto bis 0,78). Nur g: Die Prüfung c misst die Linie X = 0 jenseits
  // des Endes, hier liegt dort keine gezeichnete Straße (die eigene endet am Ende des bekannten Wegs), die Linie läuft
  // aber geradeaus auf das Auto zu.
  const schleife = newRes();
  drive('Darmstadt', 'Dreieich', 3050, 3300, schleife);
  ok(!schleife.carHazed.length && schleife.hazed > 300 && schleife.near > 10, `Nahansicht in der Schleife: Schleier am Wegende (${schleife.hazed} Bilder, ${schleife.near} mit kürzerem Verlauf): ` + schleife.carHazed.join(' | '));
  // Gegenprobe: Ohne den Schleier am Wegende (wie vor dem 17.12.2026) liegt die Linie jenseits des bekannten Wegs frei und
  // springt, wenn die Fahrt ihn verlängert – das muss der Prüfstand merken. Und die Vergleiche selbst schlagen an.
  const g = newRes();
  drive('Mainz', 'Frankfurt am Main', 8500, 10300, g, {
    patch: (navi) => {
      navi.drawHaze = () => {};
    },
  });
  ok(g.unhazed.length > 0 && g.jumps.length > 0, `Gegenprobe: ohne Schleier am Wegende merkt der Prüfstand nichts (${JSON.stringify({ frei: g.unhazed.length, sprünge: g.jumps.length })})`);
  const seen = [];
  const it = (fade, vis) => ({ fade, vis, what: 'x' });
  comparePops(new Map([['r1', it(1, 1)], ['r2', it(1, 0.2)], ['r3', it(1, 1)], ['m4', it(1, 1)]]), new Map([['r2', it(1, 0.2)], ['r3', it(0.6, 1)], ['m4', it(1, 0.5)], ['r5', it(0.9, 0.9)]]), false, (msg) => seen.push(msg));
  ok(seen.length === 4, 'Gegenprobe: Vergleich der Bilder erkennt nicht genau Verschwinden, Blendensprung, Markensprung und Auftauchen: ' + JSON.stringify(seen));
  setRoadAhead(null);
  ok(!res.pops.length, 'Nahansicht: ' + res.pops.join(' | '));
  ok(!res.jumps.length, 'Nahansicht: ' + res.jumps.join(' | '));
  ok(!res.unhazed.length, 'Nahansicht: ' + res.unhazed.join(' | '));
  ok(!res.badEnds.length, 'Nahansicht: ' + res.badEnds.join(' | '));
  ok(!res.carHazed.length && res.hazed > 3000 && res.turned > 30, `Nahansicht: Schleier am Wegende (${res.hazed} Bilder, ${res.turned} davon gedreht): ` + res.carHazed.join(' | '));
  ok(res.swaps > 0 && res.picks > 0 && res.ways > 0 && res.arrive > 200 && res.halts > 300 && res.works > 1 && res.bau > 300, 'Nahansicht: Gebotswechsel, Halte für Folgen oder Baustelle nicht gefahren ' + JSON.stringify({ ankunft: res.arrive, wechsel: res.swaps, aufOrt: res.picks, unterwegs: res.ways, halt: res.halts, baustellen: res.works, bauZuSehen: res.bau }));
  ok(res.frames > 12000 && res.hazeFrames > 300 && res.strands > 500 && res.ahead > 30 && res.behind > 30 && res.edge > 300, 'Nahansicht: zu wenig geprüft ' + JSON.stringify({ ...res, pops: res.pops.length, jumps: res.jumps.length, unhazed: res.unhazed.length, badEnds: res.badEnds.length }));
  console.log(`  Nahansicht: ${res.frames} Bilder, je Bild ${(res.items / Math.max(res.frames, 1)).toFixed(1)} Gegenstände; Linie höchstens ${res.worstPx.toFixed(2)} Bildpunkte je Bild; ${res.hazeFrames} Bilder mit Schleier am Wegende (${res.hazed} mit Schleier im Bild, ${res.turned} davon zum Auto gedreht); ${res.ends} Querstränge mit weichen Enden; sichtbar beim Einblenden: nächste Autobahn ${res.ahead}, hinter dem Auto ${res.behind}, sonst ${res.edge} Bilder; ${res.zoom} Bilder mit schnellem Zoom; ${res.arrive} Bilder Ankunft bis zur Folge, ${res.halts} im Stand, ${res.swaps + res.picks} Gebotswechsel, ${res.ways} Folge unterwegs, ${res.works} Baustellen (${res.bau} Bilder zu sehen)`);
}

console.log(`${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);
