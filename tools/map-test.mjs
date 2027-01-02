// Prüft Landkarte, Beschriftung, Navi-Weg und Spielstand ohne Grafik: node tools/map-test.mjs
// (Teil von npm test). Die Schriftbreiten schätzt eine einfache Messfunktion; im Browser misst die Leinwand.
import { readFileSync, statSync, existsSync } from 'node:fs';
import {
  project, unproject, REGIONS, landData, onLand, PLACES, PLACE_BY_INDEX, View, placeLabels, menuLayout, bucketOf,
  bucketMin, bucketScale, visiblePlaces, dotRadius, useEdgeShapes, countryName, kmPerUnit, MapPainter,
} from '../src/map/mapview.js';
import { places, nodes, edges, deRev, deLabel, deTowards, nodeTitle } from '../src/map/graph.js';
import { Line, fmtRoad, fmtKm, fmtOdo, fmtDistance, NavModel, TRAIL } from '../src/map/navroute.js';
import { MapDemo } from './mapdemo.mjs';
import { goalName } from '../src/world/kit/layout.js';
import { Persp, TiltView, ribbon } from '../src/map/persp.js';

let fails = 0;
const ok = (cond, msg) => {
  if (!cond) {
    fails++;
    if (fails < 40) console.log('FEHLER:', msg);
  }
};
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const measure = (text, font, spacing = 0) => text.length * (parseFloat(/(\d+)px/.exec(font)[1]) * 0.6 + spacing);
const overlap = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
/**
 * Pläne der Orte aus dem Stadtbaukasten (towns.js townPlan), wie die Welt sie baut: für die Brunnen der kleinen Plätze
 * im Navi. Der Baukasten bemalt Leinwände; solange er plant, gibt es eine, die nichts malt. of(sec): der Ort für
 * towns.js naviLayout (null ohne Ort), je Abschnitt einmal geplant; done(): die Leinwand wieder abbauen.
 */
async function townPlans() {
  const doc = globalThis.document;
  const nop = () => {};
  const ctx = new Proxy({}, {
    get: (o, k) => (k in o ? o[k] : k === 'measureText' ? (s) => ({ width: String(s).length * 10 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop: nop }) : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : nop),
    set: (o, k, v) => ((o[k] = v), true),
  });
  if (!doc) globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
  const { townPlan, cityKit } = await import('../src/world/xxl/towns.js');
  const K = cityKit();
  const plans = new WeakMap();
  return {
    of(sec) {
      if (sec.kind !== 'stadt' || sec.place < 0) return null;
      if (!plans.has(sec)) plans.set(sec, { plan: townPlan(K, sec) });
      return plans.get(sec);
    },
    done() {
      globalThis.document = doc;
    },
  };
}

// --- Projektion: hin und zurück ----------------------------------------------------------------
{
  const r = rng(1);
  let worst = 0;
  for (let i = 0; i < 2000; i++) {
    const lat = -70 + r() * 150;
    const lon = -180 + r() * 360;
    const p = project(lat, lon);
    const q = unproject(p.x, p.y);
    worst = Math.max(worst, Math.abs(q.lat - lat), Math.abs(q.lon - lon));
  }
  ok(worst < 1e-9, 'Projektion hin und zurück weicht ab: ' + worst);
  for (const p of places) {
    const q = unproject(PLACE_BY_INDEX[p.i].x, PLACE_BY_INDEX[p.i].y);
    ok(Math.abs(q.lat - p.lat) < 1e-9 && Math.abs(q.lon - p.lon) < 1e-9, 'Ort zurückgerechnet: ' + p.name);
  }
}

// --- Schräge Sicht des Navis: Boden ↔ Bild hin und zurück, flach = wie von oben, Bänder auf dem Boden -----------
{
  const r = rng(7);
  for (const tilt of [0, (42 * Math.PI) / 180, (60 * Math.PI) / 180]) {
    const cam = new Persp().set(326, 380, tilt, 540);
    let worst = 0;
    const o = [0, 0, 0];
    const g = [0, 0, 0];
    for (let i = 0; i < 2000; i++) {
      const gx = (r() - 0.5) * 2000;
      const gz = -250 + r() * 900;
      cam.project(gx, gz, o);
      if (!(o[2] > 0)) continue;
      cam.unproject(o[0], o[1], g);
      worst = Math.max(worst, Math.abs(g[0] - gx), Math.abs(g[1] - gz));
      ok(Math.abs(cam.depthAtY(o[1]) - gz) < 1e-6 && Math.abs(cam.scaleAtY(o[1]) - o[2]) < 1e-9, 'Tiefe/Maßstab einer Bildzeile');
      if (tilt === 0) ok(Math.abs(o[0] - 326 - gx) < 1e-9 && Math.abs(380 - o[1] - gz) < 1e-9 && o[2] === 1, 'flach = von oben');
    }
    ok(worst < 1e-7, 'Persp hin und zurück weicht ab: ' + worst + ' bei Neigung ' + tilt);
    // gerade Linie am Boden bleibt im Bild gerade (Perspektive), Maßstab fällt nach hinten
    const a = cam.project(100, 0, [0, 0, 0]);
    const b = cam.project(100, 300, [0, 0, 0]);
    const c = cam.project(100, 150, [0, 0, 0]);
    const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    ok(Math.abs(cross) < 1e-6, 'Bodenlinie im Bild krumm');
    ok(tilt === 0 || (b[2] < c[2] && c[2] < a[2]), 'Maßstab nimmt nach hinten nicht ab');
  }
  // Kartenansicht in der schrägen Sicht: Kartenpunkt → Bild → Kartenpunkt
  const v = new View().set(9.5, -60, 300, 0.7, 652, 576, 326, 380);
  const tv = new TiltView(v, new Persp().set(326, 380, (42 * Math.PI) / 180, 540));
  let worst = 0;
  for (let i = 0; i < 500; i++) {
    const x = 9.5 + (r() - 0.5) * 2;
    const y = -60 + (r() - 0.5) * 2;
    const o = tv.toScreen(x, y, [0, 0, 0]);
    if (!(o[2] > 0)) continue;
    const q = tv.toWorld(o[0], o[1], [0, 0]);
    worst = Math.max(worst, Math.abs(q[0] - x), Math.abs(q[1] - y));
  }
  ok(worst < 1e-9, 'TiltView hin und zurück weicht ab: ' + worst);
  // Band: am Auto so breit wie verlangt, an der Grenze gzMax abgeschnitten, hinten schmaler
  const cam = new Persp().set(326, 380, (42 * Math.PI) / 180, 540);
  const pts = [];
  const rec = { moveTo: (x, y) => pts.push([x, y]), lineTo: (x, y) => pts.push([x, y]), closePath() {} };
  ribbon(cam, [0, -100, 0, 0, 0, 800], 5, -200, 400, rec, false);
  const at0 = pts.filter((p) => Math.abs(p[1] - 380) < 1e-6).map((p) => p[0]).sort((a, b) => a - b);
  ok(at0.length === 2 && Math.abs(at0[0] - 321) < 1e-6 && Math.abs(at0[1] - 331) < 1e-6, 'Band am Auto nicht 10 px breit: ' + at0);
  const yFar = cam.project(0, 400, [0, 0, 0])[1];
  ok(Math.abs(Math.min(...pts.map((p) => p[1])) - yFar) < 1e-6, 'Band nicht bei gzMax abgeschnitten');
  const far = pts.filter((p) => Math.abs(p[1] - yFar) < 1e-6).map((p) => p[0]);
  ok(far.length === 2 && Math.abs(far[0] - far[1]) < 10 * 0.75, 'Band hinten nicht schmaler: ' + far);
}

// --- Landdaten: Größe, jeder Ort in einem Gebiet mit feinen Küsten und an Land -----------------------
{
  const size = statSync(new URL('../src/map/land.js', import.meta.url)).size;
  ok(size <= 70 * 1024, 'land.js größer als 70 kB: ' + size);
  ok(readFileSync(new URL('../src/map/land.js', import.meta.url), 'utf8').includes('Natural Earth'), 'Quelle fehlt in land.js');
  const inRegion = (p) => REGIONS.some(([w, s, e, n]) => p.lon >= w && p.lon <= e && p.lat >= s && p.lat <= n);
  for (const p of places) ok(inRegion(p), 'Ort außerhalb der Gebiete mit feinen Küsten: ' + p.name);
  for (const p of places) ok(onLand(PLACE_BY_INDEX[p.i].x, PLACE_BY_INDEX[p.i].y, 1), 'Ort liegt im Wasser (fein): ' + p.name);
  const L = landData();
  ok(L.lod[0].rings.length > 50 && L.lod[1].rings.length > L.lod[0].rings.length, 'zwei Detailstufen');
  ok(L.lod[1].countries.length === new Set(places.map((p) => p.cc)).size, 'jedes Land des Spiels hat Umrisse');
  for (const p of places) ok(countryName(p.cc) !== p.cc, 'Ländername fehlt: ' + p.cc);
}

// --- Beschriftung der großen Karte: fünf Maßstäbe ohne Überdeckung ------------------------------------
const SCALES = [4, 19, 80, 500, 4000];
for (const scale of SCALES) {
  const b = bucketOf(scale);
  const s = bucketMin(b);
  const bs = bucketScale(b);
  const { labels, shown } = menuLayout(b, measure);
  const boxes = labels.map((l) => [l.x * s + l.dx, l.y * s + l.dy, l.x * s + l.dx + l.w, l.y * s + l.dy + l.h, l]);
  let bad = 0;
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      if (Math.abs(boxes[i][0] - boxes[j][0]) > 600) continue;
      if (overlap(boxes[i], boxes[j])) bad++;
    }
  }
  ok(bad === 0, `Maßstab ${scale}: ${bad} Namen überdecken sich`);
  let onDot = 0;
  for (const i of shown) {
    const p = PLACE_BY_INDEX[i];
    const r = dotRadius(p, bs);
    const d = [p.x * s - r, p.y * s - r, p.x * s + r, p.y * s + r];
    for (const q of boxes) if (Math.abs(q[0] - d[0]) < 600 && overlap(q, d)) onDot++;
  }
  ok(onDot === 0, `Maßstab ${scale}: ${onDot} Namen liegen auf Ortspunkten`);
  for (const i of shown) ok(labels.some((l) => l.kind === 'place' && l.i === i), `Maßstab ${scale}: Punkt ohne Namen: ${places[i].name}`);
  ok(shown.size > 0 && labels.length >= shown.size, `Maßstab ${scale}: keine Orte`);
}
// Navi (gedrehte Ansicht, Namen je Bild): placeLabels setzt nichts übereinander
{
  const r = rng(7);
  const v = new View();
  for (let k = 0; k < 40; k++) {
    const p = PLACES[Math.floor(r() * PLACES.length)];
    v.set(p.x, p.y, 200 + r() * 4000, r() * Math.PI * 2, 652, 576, 326, 380);
    const cands = [...visiblePlaces(bucketOf(v.scale))].map((i) => {
      const q = PLACE_BY_INDEX[i];
      return { x: q.x, y: q.y, w: measure(q.name, '600 18px x') + 8, h: 24, r: 6, key: i };
    });
    const out = placeLabels(v, cands, { dots: cands.map((c) => ({ x: c.x, y: c.y, r: 6 })) });
    const boxes = out.map((L) => [L.x, L.y, L.x + L.w, L.y + L.h]);
    let bad = 0;
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if (overlap(boxes[i], boxes[j])) bad++;
    ok(bad === 0, `Navi-Ansicht ${k}: ${bad} Namen überdecken sich`);
    ok(out.every((L) => L.x >= 4 && L.y >= 4 && L.x + L.w <= 648 && L.y + L.h <= 572), `Navi-Ansicht ${k}: Name ragt aus dem Bild`);
  }
}

// --- Jeder Ort ist in irgendeiner Zoomstufe antippbar (Trefferfläche ≥ 40 Bildpunkte) ---------------------
{
  const firstB = bucketOf(2.6);
  const lastB = bucketOf(9000);
  for (const p of places) {
    let tappable = false;
    for (let b = firstB; b <= lastB && !tappable; b++) {
      const { shown } = menuLayout(b, measure);
      if (!shown.has(p.i)) continue;
      const s = bucketMin(b);
      const q = PLACE_BY_INDEX[p.i];
      // die Trefferfläche (Halbmesser 22) gehört dem Ort, wenn kein anderer gezeigter Punkt näher als 40 Bildpunkte liegt
      let near = Infinity;
      for (const j of shown) {
        if (j === p.i) continue;
        const o = PLACE_BY_INDEX[j];
        if (Math.abs(o.x - q.x) * s > 60) continue;
        near = Math.min(near, Math.hypot(o.x - q.x, o.y - q.y) * s);
      }
      tappable = near >= 40;
    }
    ok(tappable, 'Ort in keiner Zoomstufe antippbar: ' + p.name);
  }
}

// --- Kurvige Straße: Kurs ohne Zucken an den Stützpunkten --------------------------------------------------
{
  // Kunststraße: Zickzack mit 40-m-Stützpunkten um eine Sinuswelle (Wellenlänge 1,5 km, Ausschlag 250 m)
  const L = new Line();
  const pts = [];
  const KM = 1 / 111.32;
  for (let i = 0; i <= 600; i++) {
    const x = i * 0.04 * KM;
    pts.push(x, Math.sin((i * 0.04 * 2 * Math.PI) / 1.5) * 0.25 * KM + (i % 2 ? 0.006 : -0.006) * KM);
  }
  L.push(pts, 0, 24000);
  const d = [0, 0];
  let prev = null;
  let worst = 0;
  for (let a = 0.6 * KM; a < L.len - 0.6 * KM; a += 0.01 * KM) {
    L.dirAt(a, 0.3 * KM, d);
    const h = Math.atan2(d[1], d[0]);
    if (prev !== null) worst = Math.max(worst, Math.abs(Math.atan2(Math.sin(h - prev), Math.cos(h - prev))));
    prev = h;
  }
  ok(worst < (3 * Math.PI) / 180, 'Kurs springt auf kurviger Straße um ' + ((worst * 180) / Math.PI).toFixed(2) + '°');

  // ganze Fahrt mit genauen (hier: künstlich kurvigen) Verläufen über den einen Anschluss useEdgeShapes
  useEdgeShapes((i) => {
    const e = edges[i];
    const a = nodes[e.a];
    const b = nodes[e.b];
    const n = 80;
    const lat = new Float64Array(n);
    const lon = new Float64Array(n);
    for (let k = 0; k < n; k++) {
      const t = k / (n - 1);
      const w = Math.sin(t * Math.PI * 6) * 0.02 * Math.sin(t * Math.PI);
      lat[k] = a.lat + (b.lat - a.lat) * t + w;
      lon[k] = a.lon + (b.lon - a.lon) * t - w;
    }
    return { n, lat, lon, elev: new Float32Array(n), matched: 2 };
  });
  const demo = new MapDemo({ start: 'Erlensee', rng: rng(3) });
  demo.target('Würzburg');
  let last = null;
  let jumps = 0;
  let nan = 0;
  for (let k = 0; k < 6000; k++) {
    demo.advance(36 / 15, 1 / 15);
    const P = demo.model.pose;
    if (!Number.isFinite(P.x + P.y + P.dx + P.dy)) nan++;
    const h = Math.atan2(P.dy, P.dx);
    if (last !== null && !demo.model.hop && Math.abs(Math.atan2(Math.sin(h - last), Math.cos(h - last))) > (2.6 / 15) * 1.01) jumps++;
    last = h;
  }
  useEdgeShapes(null);
  ok(nan === 0, 'Navi-Lage nicht endlich: ' + nan);
  ok(jumps === 0, 'Kurs dreht schneller als 150°/s: ' + jumps);
  ok(places[demo.visits[0]]?.name === 'Würzburg', 'Prüffahrt kommt nicht in Würzburg an: ' + demo.visits.join(', '));
  // (Codex, 1.1.2027: In wegweiser-test begannen vier von neun Fahrten in Erlensee, weil es den genannten Startknoten nicht gab)
  for (const [was, tut] of [['Start', () => new MapDemo({ start: 'Nirgendwo' })], ['Ziel', () => demo.target('Nirgendwo')]]) {
    let gemeldet = false;
    try {
      tut();
    } catch {
      gemeldet = true;
    }
    ok(gemeldet, `Prüffahrt nimmt als ${was} einen Ort hin, den es auf der Karte nicht gibt`);
  }
}

// --- Verbindungsfahrbahnen: im Bogen auf die nächste Autobahn, nicht erst geradeaus weg und dann zurück ---------
// (die Auffahrt danach legt die Fahrt erst an, wenn das Auto schon auf der Verbindung ist; das Navi nimmt bis dahin
// die Auffahrt, die die Fahrt wählen wird). Zwölf Fahrten, nicht sechs: Welche Kreuze sie treffen, hängt am Straßennetz, und
// sechs trafen mit den Bundesstraßen vom 1.1.2027 nur noch vier Verbindungen (zwölf treffen acht, ohne sie dreizehn).
{
  let conns = 0;
  let wide = 0;
  for (let r = 0; r < 12; r++) {
    const R = rng(100 + r);
    const demo = new MapDemo({ start: Math.floor(R() * nodes.length), rng: R });
    demo.pickTarget();
    const seen = new Set();
    for (let k = 0; k < 6000; k++) {
      demo.advance(30 / 15, 1 / 15);
      // auf der Rampe: wie das Navi die Verbindung davor zeichnet
      const L = demo.trip.cur.sections;
      const i = L.indexOf(demo.trip.section);
      const sec = L[i + 1];
      if (demo.trip.section.kind !== 'ramp' || !sec || sec.kind !== 'conn' || seen.has(sec.id)) continue;
      const c = demo.model.cache.get(sec.id);
      if (!c) continue;
      seen.add(sec.id);
      const P0 = c.pieces[0].pts;
      let far = 0;
      for (const p of c.pieces) {
        for (let j = 0; j < p.pts.length; j += 2) far = Math.max(far, Math.hypot(p.pts[j] - P0[0], p.pts[j + 1] - P0[1]) * kmPerUnit(P0[1]));
      }
      conns++;
      if (far > 1.2) wide++;
    }
  }
  ok(conns >= 5, 'zu wenige Verbindungsfahrbahnen geprüft: ' + conns);
  ok(wide === 0, `Verbindungsfahrbahn läuft weiter als 1,2 km weg: ${wide} von ${conns}`);
}

// --- Keine Haarnadeln im gefahrenen Weg: Ortsbesuche (meist liegt der Knoten genau in der Ortsmitte, die Rampe
// verlässt die Autobahn also hinter ihr), Wenden an Kreuzen, Start im Ort. Eine Haarnadel: der Kurs dreht sich auf
// höchstens 400 m Weg um mehr als 150 Grad. Gewollte Wenden im Kreisverkehr einer Ortsdurchfahrt zählen nicht.
// Bis zum 1.1.2027 hing die Prüfung an ihren Startwerten: Die Fahrten ab 505, 1505, 2505 und 3505 trafen auf 11.800 km neun
// Haarnadeln, die in der Zeichnung der Karte lagen. Seit die Linie keine Runden mehr dreht (Code-Audit 11, R84-A182:
// navroute.js dubins, einfaedeln, kreuzweg; geprüft in kringel-test), ist es noch eine, am Ufer hinter Konstanz (ab 2505).
{
  let pins = 0;
  let km = 0;
  const towns = new Set();
  const where = [];
  for (const r of [505, 1505, 3505].flatMap((s) => Array.from({ length: 16 }, (_, k) => s + k))) {
    const R = rng(r);
    const demo = new MapDemo({ start: Math.floor(R() * nodes.length), rng: R });
    // nahe Ziele (15–150 km), damit viele Orte angefahren werden
    const near = () => {
      const D = demo.trip.distances();
      const pool = places.filter((p) => D.toPlace(p.i).km > 15 && D.toPlace(p.i).km < 150);
      if (pool.length) demo.target(pool[Math.floor(R() * pool.length)].i);
      else demo.pickTarget();
    };
    near();
    const H = []; // [Kurs, Weg in km]
    let last = null;
    for (let k = 0; k < 6000; k++) {
      if (demo.trip.target < 0) near();
      demo.advance(30 / 15, 1 / 15);
      const P = demo.model.pose;
      if (demo.trip.section.kind === 'stadt') towns.add(demo.trip.section.id + ':' + r);
      if (demo.model.hop) {
        last = null;
        continue;
      }
      if (last) {
        const d = Math.hypot(P.x - last[0], P.y - last[1]) * kmPerUnit(P.y);
        if (d < 0.02) continue;
        if (d > 3) {
          last = null;
          H.length = 0;
          continue;
        }
        km += d;
        const h = Math.atan2(P.y - last[1], P.x - last[0]);
        H.push([h, d]);
        let acc = 0;
        for (let i = H.length - 2; i >= 0 && acc < 0.4; i--) {
          acc += H[i + 1][1];
          if (Math.abs(Math.atan2(Math.sin(h - H[i][0]), Math.cos(h - H[i][0]))) > (150 * Math.PI) / 180) {
            if (demo.trip.section.kind !== 'stadt') {
              pins++;
              where.push(demo.trip.section.kind + ' ' + Math.round(demo.trip.s));
            }
            H.length = 0;
            break;
          }
        }
      }
      last = [P.x, P.y];
    }
  }
  ok(km > 5000 && towns.size >= 48, `Haarnadel-Prüfung fährt zu wenig: ${km.toFixed(0)} km, ${towns.size} Ortsdurchfahrten`);
  ok(pins === 0, `Haarnadeln im Navi-Weg: ${pins} auf ${km.toFixed(0)} km (${where.slice(0, 6).join(', ')})`);
}

// --- Navi und Welt passen zusammen (COMMON.md §9) ------------------------------------------------------------
// 50 Fahrten mit dem gedachten Auto: jede Ansage nennt eine Stelle, die die Fahrt wirklich hat, in Metern der Fahrt
// (Ausfahrt: Gabelung, Ziel: Zielpunkt, Überfahrt: Terminal), mit den Texten der Schilder dort; Ausfahrten hinter
// dem Horizont liegen später genau dort, wo die Ansage sie versprach. Die Nahansicht zeichnet jede Fahrbahn dort,
// wo die Welt sie baut (trip.locate und trip.shears, Rampen im Bogen R(u)), und biegt sie sauber längs einer
// gewundenen Linie (Format von course.preview).
// Entfernungen in Worten: Meter Straße wie auf Tafeln und Baken, Reisekilometer mit einer Stelle unter 10 km; beim
// Wechsel der Einheit dieselbe Strecke
ok(fmtRoad(250) === '250 m' && fmtRoad(1000) === '1000 m' && fmtRoad(1024) === '1000 m' && fmtRoad(84) === '80 m' && fmtRoad(3) === '0 m', 'Meter Straße: ' + [250, 1000, 1024, 84, 3].map(fmtRoad).join(' / '));
ok(fmtKm(2.44) === '2,5 km' && fmtKm(2.4) === '2,4 km' && fmtKm(9.96) === '10 km' && fmtKm(9.9) === '9,9 km' && fmtKm(58.4) === '58 km' && fmtKm(1234.2) === '1.234 km', 'Reisekilometer: ' + [2.44, 2.4, 9.96, 9.9, 58.4, 1234.2].map(fmtKm).join(' / '));
ok(fmtOdo(0.04) === '0,0 km' && fmtOdo(8.59) === '8,5 km' && fmtOdo(99.97) === '99 km' && fmtOdo(100) === '100 km', 'Kilometerzähler: ' + [0.04, 8.59, 99.97, 100].map(fmtOdo).join(' / '));
ok(fmtDistance({ km: 0.48, m: 480, real: true }) === '500 m' && fmtDistance({ km: 0.52, m: 28, real: false }) === '0,6 km', 'Wechsel der Einheit: ' + fmtDistance({ km: 0.48, m: 480, real: true }) + ' / ' + fmtDistance({ km: 0.52, m: 28, real: false }));
// auf echter Straße über 1000 m bleiben es Kilometer, aufgerundet – am Wechsel wird aus „1,1 km“ „1000 m“
const realRoad = [1150, 1020, 1000, 975, 2600].map((m) => fmtDistance({ km: m / 1000, m, real: true }));
ok(realRoad.join(' / ') === '1,2 km / 1,1 km / 1000 m / 1000 m / 2,6 km', 'Echte Straße über 1000 m: ' + realRoad.join(' / '));
{
  const { roadAhead, setRoadAhead, closeScene, curvePoint, STEP } = await import('../src/map/roadahead.js');
  const { J, R } = await import('../src/game/trip.js');
  const nodeTitleOf = (await import('../src/map/graph.js')).nodeTitle;
  const r = rng(77);
  const starts = nodes.map((n, i) => i).filter((i) => nodes[i].places.length && nodes[i].cc === 'DE');
  const n = { exit: 0, far: 0, farKept: 0, arrive: 0, transit: 0, then: 0, wende: 0, scenes: 0, roads: 0, ramps: 0, forks: 0, pins: 0, trips: 0 };
  const bad = [];
  const fail = (msg) => {
    if (bad.length < 12) bad.push(msg);
  };
  const near = (a, b, tol = 0.01) => Math.abs(a - b) <= tol;
  // X einer Linie der Nahansicht an der Stelle d (linear zwischen den Stützpunkten)
  const xAt = (pts, d) => {
    for (let i = 0; i + 3 < pts.length; i += 2) {
      if (pts[i] <= d && pts[i + 2] >= d) {
        const f = pts[i + 2] > pts[i] ? (d - pts[i]) / (pts[i + 2] - pts[i]) : 0;
        return pts[i + 1] + (pts[i + 3] - pts[i + 1]) * f;
      }
    }
    return NaN;
  };
  for (let t = 0; t < 50; t++) {
    const demo = new MapDemo({ start: starts[Math.floor(r() * starts.length)], rng: rng(900 + t) });
    const trip = demo.trip;
    const D = trip.distances();
    const pool = places.filter((p) => {
      const km = D.toPlace(p.i).km;
      return km > 20 && km < (t % 5 === 0 ? 900 : 160);
    });
    if (!pool.length) continue;
    demo.target(pool[Math.floor(r() * pool.length)].i);
    n.trips++;
    const promised = new Map(); // Knoten → {s, head}: Ausfahrten hinter dem Horizont
    for (let k = 0; k < 2600; k++) {
      demo.advance(16, 0.4);
      if (trip.target < 0) demo.target(pool[Math.floor(r() * pool.length)].i);
      // versprochene Ausfahrten: sobald die Gabelung angelegt ist, muss sie dort liegen
      for (const sec of trip.cur.sections) {
        const f = sec.fork;
        const pr = f && promised.get(f.node);
        if (!pr) continue;
        promised.delete(f.node);
        if (Math.abs(f.s - pr.s) > 1) fail(`Ausfahrt ${pr.head}: versprochen bei ${pr.s.toFixed(0)}, gebaut bei ${f.s.toFixed(0)}`);
        else n.farKept++;
      }
      if (k % 5) continue;
      const ins = demo.model.instruction();
      const g = trip.guidance();
      if (ins.turn === 'exit') {
        if (ins.fork) {
          n.exit++;
          const f = ins.fork;
          if (!near(ins.dist, f.s - trip.s)) fail(`Entfernung ${ins.dist} statt ${f.s - trip.s} zu ${ins.head}`);
          if (!trip.cur.sections.some((c) => c.fork === f) || f.taken) fail('Ansage meint eine Gabelung, die nicht vor uns liegt: ' + ins.head);
          if (!(f.forced || trip.planFor(f) === 'exit')) fail('Ansage zu einer Gabelung, an der die Route bleibt: ' + ins.head);
          const sg = trip.signs(f);
          if (ins.head !== sg.title) fail(`Name „${ins.head}“ ≠ Schild „${sg.title}“`);
          const th = g.then;
          if (th) {
            n.then++;
            // „dann wenden:“ genau dann, wenn die Route hinter der Ausfahrt dieselbe Straße in Gegenrichtung nimmt
            // (die steht auf keinem Schild der Gabelung); sonst steht das „dann …“ auf dem Schild
            if (th.wende) n.wende++;
            const hit =
              th.type === 'ziel' ? sg.places.includes(places[th.place].name) && ins.sub === 'dann zum Ziel ' + places[th.place].name
                : th.type === 'ab' || th.type === 'land'
                  ? th.wende
                    ? ins.sub === 'dann wenden: ' + th.road + ' Richtung ' + th.towards && th.road === deLabel(deRev(f.de)) && th.towards === deTowards(deRev(f.de)).name
                    : ins.sub === 'dann ' + th.road + ' Richtung ' + th.towards && sg.exits.some((e) => e.road === th.road && e.towards === th.towards)
                  : sg.exits.some((e) => e.kind === th.type && e.towards === nodes[th.to].name) && ins.sub.endsWith(' nach ' + nodes[th.to].name);
            if (!hit) fail(`„${ins.sub}“ steht nicht auf dem Schild ${sg.title}: ${JSON.stringify(sg.exits)}`);
          }
        } else {
          n.far++;
          if (!g.far || !near(ins.dist, g.dist)) fail('Ausfahrt hinter dem Horizont ohne Entfernung der Fahrt: ' + ins.head);
          if (ins.head !== nodeTitleOf(g.node) && ins.head !== 'Autobahnende') fail('Name hinter dem Horizont: ' + ins.head);
          promised.set(g.node, { s: trip.s + g.dist, head: ins.head });
        }
      } else if (ins.turn === 'arrive') {
        n.arrive++;
        const c = trip.cur.sections.find((q) => q.kind === 'stadt' && q.place === trip.target && !q.spotDone && q.s1 > trip.s);
        if (!c || !near(ins.dist, c.spotS - trip.s)) fail('Ziel-Entfernung ohne Zielpunkt: ' + ins.head);
        if (c && (ins.head !== goalName(places[c.place]) || ins.short !== places[c.place].name)) fail('Zielname ≠ Brunnen und Ortsschild: ' + ins.head);
      } else if (ins.turn === 'faehre' || ins.turn === 'zug' || ins.turn === 'flug') {
        n.transit++;
        const c = trip.cur.sections.find((q) => q.kind === 'term' && !q.arrival && q.transit === ins.turn && q.s1 > trip.s);
        if (!c || !near(ins.dist, (c.spotS ?? c.s0) - trip.s)) fail('Überfahrt ohne Terminal an der Stelle: ' + ins.head);
      } else if (ins.dist !== 0) fail(`Ansage ${ins.turn} „${ins.head}“ mit Entfernung ${ins.dist}, aber ohne Stelle`);
      // Nahansicht: jede Fahrbahn dort, wo die Welt sie baut
      if (k % 25) continue;
      n.scenes++;
      const sc = closeScene(trip, 2200, 500, ins);
      const sh = trip.shears();
      const world = (sec, so, x) => {
        const l = trip.locate(sec, so, x);
        const f = sh.get(l.frame);
        return f ? l.x + f.a + f.b * (so - trip.s) : NaN;
      };
      for (const rd of sc.roads) {
        if (!rd.sec) continue;
        n.roads++;
        const sec = rd.sec;
        const mid = rd.kind === 'rampe' ? 9 : rd.kind === 'stadt' ? 7.375 : 7.25;
        for (let q = 0; q < 6; q++) {
          const d = rd.pts[0] + ((rd.pts[rd.pts.length - 2] - rd.pts[0]) * q) / 5;
          const want = world(sec, trip.s + d, mid);
          if (Number.isFinite(want) && Math.abs(xAt(rd.pts, d) - want) > 0.05) fail(`${sec.kind} bei d=${d.toFixed(0)}: Nahansicht ${xAt(rd.pts, d).toFixed(2)} m, Welt ${want.toFixed(2)} m`);
        }
        // eine Rampe beginnt im Bogen der Gabelung: um R(u) neben dem Verzögerungsstreifen der Autobahn
        if (sec.kind === 'ramp' && sec.link) {
          const ab = sc.roads.find((q) => q.kind === 'ab');
          const u = 60;
          const d = sec.link.s + u - trip.s;
          if (ab && d > rd.pts[0] && d < rd.pts[rd.pts.length - 2] && d > ab.pts[0] && d < ab.pts[ab.pts.length - 2]) {
            const gap = xAt(rd.pts, d) - xAt(ab.pts, d);
            n.ramps++;
            if (!near(gap, J.L0 + R(u), 0.05)) fail(`Rampe ${u} m hinter der Gabelung ${gap.toFixed(2)} m neben der Autobahn statt ${(J.L0 + R(u)).toFixed(2)}`);
          }
        }
      }
      // die Route folgt an jeder Gabelung im Bild dem geplanten Zweig: Rampe bei „abfahren“, Autobahn bei „bleiben“
      const ab = sc.roads.find((q) => q.kind === 'ab' && q.role === 'cur');
      for (const c of trip.cur.sections) {
        const f = c.fork;
        if (!f || f.taken || !f.branch || !ab) continue;
        const d = f.s + 150 - trip.s;
        if (d < 0 || d > 2100) continue;
        const ramp = sc.roads.find((q) => q.sec === f.branch.sections[0]);
        const want = f.forced || trip.planFor(f) === 'exit' ? (ramp ? xAt(ramp.pts, d) : NaN) : xAt(ab.pts, d);
        const got = xAt(sc.route, d);
        if (!Number.isFinite(want)) continue;
        n.forks++;
        if (!near(got, want, 0.05)) fail(`Route an der Gabelung ${trip.signs(f).title}: ${got.toFixed(2)} m statt ${want.toFixed(2)} m (${trip.planFor(f)})`);
        break;
      }
      const pin = sc.marks.find((mk) => mk.type === 'pin');
      if (pin) {
        n.pins++;
        // Zielpunkt der Welt: der Ortsabschnitt, dessen Ziel noch aussteht (kommt dasselbe Ziel gleich nach der Ankunft
        // wieder, liegt der alte Abschnitt mit erledigtem Zielpunkt noch auf dem Weg)
        const c = trip.cur.sections.concat(...trip.paths().map((p) => p.path.sections)).find((q) => q.kind === 'stadt' && q.place === pin.place && q.spotS !== undefined && !q.spotDone);
        if (!c || !near(pin.d, c.spotS - trip.s)) fail('Zielfahne nicht am Zielpunkt der Fahrt');
      }
    }
  }
  ok(!bad.length, 'Navi und Welt: ' + bad.join(' | '));
  ok(n.trips >= 50 && n.exit > 200 && n.far > 50 && n.farKept > 20 && n.arrive > 50 && n.scenes > 2000 && n.roads > 6000 && n.ramps > 50 && n.forks > 300 && n.pins > 20, 'Navi und Welt: zu wenig geprüft ' + JSON.stringify(n));
  // Die Orte der XXL-Welt in der Nahansicht (towns.js naviLayout über setTownLayout, wie src/main.js es anschließt):
  // die Zielfahne steckt im Zielbrunnen auf der Insel des Straßenbaus (plan.js squareOf) statt am Zielpunkt davor,
  // der Platz liegt in jedem Ort der Nahansicht um seinen Brunnen und reicht bis an den Bordstein der geweiteten
  // Fahrbahn, Nebenstraßen gibt es keine. Die Route endet am Zielpunkt; der Brunnen steht links neben der eigenen
  // Spur, so weit hinter dem Haltepunkt, dass ihn der Fahrer im Seitenfenster hat (SIDE_VIEW: gut 65° gegen die
  // Fahrtrichtung).
  {
    const { setTownLayout, setEpisodeDone, LADE_X } = await import('../src/map/roadahead.js');
    const { naviLayout } = await import('../src/world/xxl/towns.js');
    const { squareOf, SIDE_VIEW, STOP_AFTER_SPOT } = await import('../src/world/xxl/plan.js');
    const { PROFILES } = await import('../src/game/trip.js');
    const { chargeOf } = await import('../src/world/xxl/charge.js');
    const { automatOf } = await import('../src/world/xxl/kaugummi.js');
    // die Brunnen der kleinen Plätze stehen erst im Plan des Orts (towns.js townPlan, wie die Welt ihn baut)
    const plaene = await townPlans();
    setTownLayout((trip, sec) => naviLayout(sec, plaene.of(sec)));
    // nach der Folge einer Durchfahrt (Game.wayDone) ist dort keine zweite möglich: hier in jedem zweiten Ort
    const done = (sec) => sec.place % 2 === 0;
    setEpisodeDone(done);
    const e = { trips: 0, scenes: 0, squares: 0, startSquares: 0, pins: 0, brunnen: 0, nebenbrunnen: 0, startbrunnen: 0, erledigt: 0, ankunft: 0, lade: 0, ladepark: 0, kaugummi: 0, fahne: 0, halt: 0, geist: 0 };
    const ROADSIDE = new Set(['brunnen', 'lade', 'kaugummi']);
    const rt = rng(78); // eigener Zufall: die Fahrten der anderen Blöcke bleiben, wie sie sind
    for (let t = 0; t < 16; t++) {
      const demo = new MapDemo({ start: starts[Math.floor(rt() * starts.length)], rng: rng(1700 + t) });
      const trip = demo.trip;
      const D = trip.distances();
      const pool = places.filter((p) => {
        const km = D.toPlace(p.i).km;
        return km > 20 && km < 160;
      });
      if (!pool.length) continue;
      demo.target(pool[Math.floor(rt() * pool.length)].i);
      e.trips++;
      for (let k = 0; k < 2600 && trip.target >= 0; k++) {
        demo.advance(16, 0.4);
        // jede zweite Fahrt plant den Ladestopp an der Säule des nächsten Orts voraus (dort steht der grüne Kreis)
        if (t % 2 && trip.post < 0) {
          const c = trip.cur.sections.find((q) => q.kind === 'stadt' && !q.start && q.place >= 0 && q.place !== trip.target && q.postS > trip.s + 600);
          if (c) trip.setPost(c.place);
        }
        if (k % 5) continue;
        e.scenes++;
        const sc = closeScene(trip, 2200, 500, demo.model.instruction());
        const sh = trip.shears();
        const world = (sec, so, x) => {
          const l = trip.locate(sec, so, x);
          const f = sh.get(l.frame);
          return f ? l.x + f.a + f.b * (so - trip.s) : NaN;
        };
        for (const tw of sc.towns) {
          const sq = squareOf(tw.sec);
          const q = tw.square;
          if (tw.streets.length) fail(`${places[tw.place].name}: Nebenstraßen im Navi, die der Ort nicht hat`);
          if (!sq) {
            // ohne Insel (Startort): der Platz, wie ihn der Plan des Orts zeigt (rechts der Straße)
            const L = naviLayout(tw.sec, plaene.of(tw.sec));
            if (q && !(L && near(q.d, L.square.s - trip.s) && near(q.X, world(tw.sec, L.square.s, L.square.x)))) fail(`${places[tw.place].name}: Platz des Startorts nicht, wo ihn sein Plan zeigt`);
            if (q) e.startSquares++;
            continue;
          }
          if (!q) {
            // mit Insel fehlt er nur, wo die Straße dort noch nicht gezeichnet ist
            if (sq.s - trip.s > tw.pts[0] && sq.s - trip.s < tw.pts[tw.pts.length - 2]) fail(`${places[tw.place].name}: Insel der Welt ohne Platz im Navi`);
            continue;
          }
          e.squares++;
          if (!near(q.d, sq.s - trip.s) || !near(q.X, world(tw.sec, sq.s, sq.x)) || !near(q.r, sq.x - sq.aL)) fail(`${places[tw.place].name}: Platz des Navis nicht um die Insel der Welt`);
        }
        // Jede Ladesäule, jeder Kaugummiautomat (Besitzer, 16.12.2026: „Ich hätte gerne jeden Brunnen, jede Ladesäule
        // und jeden Kaugummiautomaten im Navi“) und jeder Brunnen, an dem BrunnenTV möglich ist (17.12.2026: „Es sollten
        // nur Brunnen ins Navi kommen, wo Brunnen TV möglich ist“) genau dort, wo die Welt ihn baut: der Brunnen auf der
        // Insel des Straßenbaus, solange es in dieser Durchfahrt keine Folge gab (Game.wayOffer) – kein Nebenbrunnen der
        // kleinen Plätze, keiner im Startort –, die Säulen des Ladeparks jedes Orts und jedes Abschnitts 'park' (hinter
        // den Ausfahrten, an den Rasthöfen der Landstraße), der Automat – nur wo die Straße gezeichnet ist, und keins
        // doppelt. Am Ziel steckt im Hauptbrunnen die Fahne, am geplanten Halt steht der grüne Kreis.
        {
          const lo = trip.s - 500;
          const hi = trip.s + 2200;
          const want = [];
          const has = (type) => sc.marks.some((mk) => mk.type === type);
          for (const { path: p, role } of trip.paths()) {
            // auf einem verlassenen Weg (Geist) dürfen sie noch stehen, solange sie mit ihm ausblenden (die Welt zeigt
            // ihn noch), müssen aber nicht; Fahne und Halt gibt es dort nicht
            const opt = role === 'ghost';
            const end = role === 'cur' ? p.s1 : trip.drawnEnd(p);
            for (const sec of p.sections) {
              if (sec.s0 > hi || sec.s1 < lo || sec.s0 > end || !trip.visible(sec, p)) continue;
              const inside = (so) => so >= Math.max(sec.s0, lo) && so <= Math.min(sec.s1, hi, end);
              const add = (type, so, x, what) => {
                if (inside(so)) want.push({ type, d: so - trip.s, X: world(sec, so, x), what, sec, opt });
              };
              const town = sec.kind === 'stadt' && sec.place >= 0;
              if (town) {
                const flag = !opt && sec.place === trip.target && sec.spotS !== undefined && !sec.spotDone && sec.spotS >= lo && sec.spotS <= hi;
                // der Brunnen auf der Insel des Straßenbaus (wo es eine gibt); die übrigen des Plans zählen nur mit
                const isl = squareOf(sec);
                if (isl && flag) e.fahne += has('pin') ? 1 : 0;
                // am eben erreichten Ziel keiner, solange die Ankunft läuft (dort beginnt gleich die Folge; Audit 10, N1)
                else if (isl && sec === trip.arrivedSec) e.ankunft += inside(isl.s) ? 1 : 0;
                else if (isl && done(sec)) e.erledigt += inside(isl.s) ? 1 : 0;
                else if (isl) add('brunnen', isl.s, isl.x, 'brunnen');
                for (const f of plaene.of(sec).plan.layout.fountains) if (!(isl && f.goal) && inside(sec.s0 - f.z)) e[isl ? 'nebenbrunnen' : 'startbrunnen']++;
                const a = automatOf(sec);
                if (a) add('kaugummi', a.s, a.x, 'kaugummi');
              }
              const c = town || sec.kind === 'park' ? chargeOf(sec) : null;
              const planned = !opt && (sec.kind === 'park' ? sec.park === trip.stop && sec.spotS !== undefined && !sec.spotDone && sec.spotS >= lo && sec.spotS <= hi : town && trip.post === sec.place && sec.postS !== undefined && !sec.postDone && sec.postS >= lo && sec.postS <= hi);
              if (c && planned) e.halt += has('park') ? 1 : 0;
              else if (c) add('lade', sec.s0 + c.u, LADE_X, sec.kind === 'park' ? 'ladepark' : 'lade');
            }
          }
          const got = sc.marks.filter((mk) => ROADSIDE.has(mk.type));
          const used = new Set();
          for (const wm of [...want.filter((q) => !q.opt), ...want.filter((q) => q.opt)]) {
            const i = got.findIndex((mk, j) => !used.has(j) && mk.type === wm.type && near(mk.d, wm.d) && near(mk.X, wm.X));
            if (i < 0) {
              if (!wm.opt) fail(`${wm.what} in ${wm.sec.kind === 'park' ? 'Ladepark' : places[wm.sec.place].name} fehlt im Navi oder steht woanders (${wm.d.toFixed(1)} m voraus, ${wm.X.toFixed(1)} m quer)`);
              continue;
            }
            used.add(i);
            if (wm.opt) {
              e.geist++;
              // ein Brunnen auf einem verlassenen Zweig blendet gleich ab der Gabelung aus (dort ist keine Folge mehr möglich)
              if (wm.type === 'brunnen' && !(got[i].fade < 1)) fail(`Brunnen auf einem verlassenen Zweig in ${places[wm.sec.place].name} blendet nicht aus`);
            } else e[wm.what]++;
          }
          for (const [j, mk] of got.entries()) {
            if (used.has(j)) continue;
            if (mk.type === 'brunnen') fail(`Brunnen im Navi, an dem keine Folge möglich ist (${mk.d.toFixed(1)} m voraus, ${mk.X.toFixed(1)} m quer)`);
            else fail(`${mk.type} im Navi, das die Welt dort nicht hat (${mk.d.toFixed(1)} m voraus)`);
          }
        }
        const pin = sc.marks.find((mk) => mk.type === 'pin');
        if (!pin) continue;
        e.pins++;
        const c = trip.cur.sections.concat(...trip.paths().map((p) => p.path.sections)).find((q) => q.kind === 'stadt' && q.place === pin.place && q.spotS !== undefined && !q.spotDone);
        const sq = c ? squareOf(c) : null;
        if (!sq || !near(pin.d, sq.s - trip.s) || !near(pin.X, world(c, sq.s, sq.x))) fail('Zielfahne nicht im Zielbrunnen der Welt');
        else {
          // vom Auge des Fahrers am Halt: Winkel gegen die Fahrtrichtung bis zur Mitte des Brunnens
          const eye = { s: c.spotS + STOP_AFTER_SPOT - SIDE_VIEW.back, x: PROFILES.stadt.lanes[0].x - SIDE_VIEW.left };
          const deg = (Math.atan2(eye.x - sq.x, sq.s - eye.s) * 180) / Math.PI;
          if (!(sq.stop === c.spotS + STOP_AFTER_SPOT && deg > 55 && deg < 75 && sq.x + sq.r < PROFILES.stadt.lanes[0].x - 1)) fail(`Zielbrunnen ${(sq.s - sq.stop).toFixed(1)} m vor dem Haltepunkt, ${deg.toFixed(0)}° vom Fahrer, Mitte bei x ${sq.x.toFixed(1)}`);
          else if (sc.route.length >= 2 && sc.route[sc.route.length - 2] > c.spotS - trip.s + 0.01) fail('Route führt über den Zielpunkt hinaus');
        }
      }
    }
    setTownLayout(null);
    setEpisodeDone(null);
    ok(!bad.length, 'Orte im Navi: ' + bad.join(' | '));
    ok(e.trips >= 12 && e.scenes > 1000 && e.squares > 300 && e.pins > 30, 'Orte im Navi: zu wenig geprüft ' + JSON.stringify(e));
    plaene.done();
    ok(e.brunnen > 150 && e.erledigt > 150 && e.nebenbrunnen > 300 && e.startbrunnen > 10 && e.lade > 300 && e.ladepark > 100 && e.kaugummi > 100 && e.fahne > 30 && e.ankunft > 0 && e.halt > 20, 'Orte im Navi: zu wenig Brunnen, Ladesäulen, Automaten geprüft ' + JSON.stringify(e));
    console.log('  Orte im Navi (Platz, Zielbrunnen, Zeichen am Straßenrand aus der XXL-Welt):', JSON.stringify(e));
  }
  // Ohne Ziel nennt das Navi nur eine Stelle, die die Straße erzwingt: das Autobahnende auf dem eigenen Weg – an der
  // Gabelung der Fahrt, mit dem Text des Schilds dort, ab 1000 m mit den Pfeilen aller Spuren, und die Nahansicht
  // führt dort die Rampe hinaus. Sonst nennt es keine Stelle, nur wo die Fahrt gerade ist (die erste Fahrt beginnt
  // wie die XXL-Welt in Erlensee). 100 Fahrten: seit den Autobahnringen enden weniger Autobahnen in den Städten, und
  // seit die Ausfahrt Aachen-Brand (richtig) in Deutschland liegt, verschiebt sich die Auswahl der Startorte: 60 Fahrten
  // trafen nur noch zwei Enden.
  {
    const e = { trips: 0, ends: 0, said: 0, lanes: 0, scenes: 0, quiet: 0, onramp: 0 };
    for (let t = 0; t < 100; t++) {
      const demo = new MapDemo({ start: t ? starts[Math.floor(r() * starts.length)] : undefined, rng: rng(300 + t) });
      const trip = demo.trip;
      e.trips++;
      let last = null;
      for (let k = 0; k < 5000; k++) {
        demo.move(trip.s + 4);
        demo.model.update(0.1);
        const ins = demo.model.instruction();
        if (ins.turn === 'faehre' || ins.turn === 'zug' || ins.turn === 'flug') continue;
        const f = trip.cur.sections.map((c) => c.fork).find((q) => q && !q.taken && q.forced && q.s > trip.s);
        if (!f) {
          if (ins.turn !== 'none' || ins.dist !== 0 || ins.fork || ins.lanes) fail(`ohne Ziel und ohne Autobahnende: Ansage ${ins.turn} „${ins.head}“`);
          else e.quiet++;
          // die Auffahrt heißt nach der Autobahn, auf die sie führt (nicht nach der „Ausfahrt“ des Knotens)
          const sec = trip.section;
          if (sec.kind === 'auf') {
            const ab = trip.cur.sections.find((c) => c.s0 >= sec.s1 && c.kind === 'ab');
            e.onramp++;
            if (!ab || ins.head !== 'Auffahrt ' + deLabel(ab.de)) fail(`Auffahrt ohne Ziel heißt „${ins.head}“`);
          }
          continue;
        }
        if (f !== last) e.ends++;
        last = f;
        e.said++;
        if (ins.turn !== 'exit' || ins.fork !== f || !near(ins.dist, f.s - trip.s)) fail(`Autobahnende ohne Ziel nicht an der Gabelung angesagt: ${ins.turn} „${ins.head}“ ${ins.dist}`);
        if (ins.head !== trip.signs(f).title || !ins.sub) fail(`Autobahnende ohne Ziel: „${ins.head}“ / „${ins.sub}“ statt Schild „${trip.signs(f).title}“`);
        if (trip.section.kind === 'ab' && ins.dist <= 1000) {
          e.lanes++;
          if (!ins.lanes || ins.lanes.use.length !== ins.lanes.n) fail('Autobahnende ohne Ziel: nicht alle Spuren führen hinaus');
        }
        if (k % 25 || ins.dist > 2000 || !f.branch) continue;
        const sc = closeScene(trip, 2200, 500, ins);
        const ramp = sc.roads.find((q) => q.sec === f.branch.sections[0]);
        const d = ins.dist + 150;
        const want = ramp ? xAt(ramp.pts, d) : NaN;
        if (!Number.isFinite(want)) continue;
        e.scenes++;
        if (!near(xAt(sc.route, d), want, 0.05)) fail(`Autobahnende ohne Ziel: Route ${xAt(sc.route, d).toFixed(2)} m statt auf der Rampe ${want.toFixed(2)} m`);
      }
    }
    ok(!bad.length, 'Navi ohne Ziel: ' + bad.join(' | '));
    ok(e.ends >= 5 && e.said > 1000 && e.lanes > 300 && e.scenes > 40 && e.quiet > 20000 && e.onramp > 500, 'Navi ohne Ziel: zu wenig geprüft ' + JSON.stringify(e));
    console.log('  Navi ohne Ziel: ' + JSON.stringify(e));
  }
  // die Linie des Adapters: ohne K2 gerade; eine gewundene Linie (Format von course.preview) biegt die Nahansicht
  // stetig und ohne Zucken, seitliche Lagen stehen senkrecht auf ihr
  const L0 = roadAhead({}, 0, 400);
  ok(L0.n === 41 && L0.x[10] === 0 && L0.z[10] === 100 && Number.isNaN(L0.psi), 'gerade Linie ohne K2');
  const wind = { n: 0, x: new Float64Array(301), z: new Float64Array(301), psi: 0.3 };
  {
    let x = 0;
    let z = 0;
    let th = 0;
    for (let i = 0; i <= 300; i++) {
      wind.x[i] = x;
      wind.z[i] = z;
      th += 0.004 * STEP * Math.sin(i / 23); // links und rechts im Wechsel, bis gut 25° je Bogen
      x -= Math.sin(th) * STEP;
      z += Math.cos(th) * STEP;
    }
    wind.n = 301;
  }
  setRoadAhead(() => wind);
  const W = roadAhead({}, 0, 3000);
  const a = [0, 0];
  const b = [0, 0];
  let worstStep = 0;
  let worstPerp = 0;
  let worstOn = 0;
  for (let d = 0; d < 2980; d += 1) {
    curvePoint(W, d, 0, a);
    curvePoint(W, d + 1, 0, b);
    worstStep = Math.max(worstStep, Math.hypot(b[0] - a[0], b[1] - a[1]));
    if (d % STEP === 0) worstOn = Math.max(worstOn, Math.hypot(a[0] - W.x[d / STEP], a[1] - W.z[d / STEP]));
    curvePoint(W, d, 12, b);
    worstPerp = Math.max(worstPerp, Math.abs(Math.hypot(b[0] - a[0], b[1] - a[1]) - 12));
  }
  setRoadAhead(null);
  ok(worstStep < 1.02 && worstOn < 1e-9 && worstPerp < 1e-6, `gewundene Linie: Schritt ${worstStep.toFixed(3)}, auf der Linie ${worstOn}, senkrecht ${worstPerp}`);
  console.log('  Navi und Welt: ' + JSON.stringify(n));
}

// --- Schräge Karte im Navi: die Ausschnitte decken den Boden immer, ohne dass ein Bild auf sie wartet ------------
// Die drei Texturen der Ausschnitte (map/warp.js) entstehen beim Laden und wechseln sich dann ab: Eine neue anzulegen ließ
// auf dem Laptop des Besitzers mitten in der Fahrt ein Bild 50 bis 70 ms warten (24.12.2026). Hier ein WebGL, das nur Buch
// führt: wie viele große Texturen es anlegt, wie viele Stücke in eine gehen, die gerade zu sehen ist, und wie viele
// Ausschnitte gezeigt werden, denen noch Stücke fehlen (dort stünde der alte).
const { Warp, SEITE } = await import('../src/map/warp.js');
const buchWarp = () => {
  const buch = { angelegt: 0, falsch: 0, luecken: 0, melde: {} };
  const stuecke = new Set(); // seit dem letzten fertigen Ausschnitt
  let gebunden = null;
  const tun = {
    createTexture: () => ({}),
    bindTexture: (_, t) => (gebunden = t),
    texStorage2D: () => buch.angelegt++,
    texSubImage2D: (_, stufe, x, y) => {
      stuecke.add(x + ',' + y);
      if (buch.warp.tex.includes(gebunden)) buch.falsch++;
    },
    generateMipmap: () => {
      if (stuecke.size !== (SEITE / 512) ** 2) buch.luecken++;
      stuecke.clear();
    },
    isContextLost: () => false,
  };
  const gl = new Proxy({}, { get: (_, k) => tun[k] || (/^[A-Z0-9_]+$/.test(String(k)) ? k : () => ({})) });
  buch.warp = new Warp({ width: 1, height: 1, addEventListener: (was, f) => (buch.melde[was] = f) }, gl, true);
  return buch;
};
// Fahrten mit dem echten NaviScreen auf einer Leinwand, die nichts malt (WebGL als Attrappe). Schlechtester Fall:
// genau ein Stück je Bild (budget 0). Gezählt wird in jedem Bild der Kartenansicht, ob der vordere Ausschnitt oder die
// Reserve den sichtbaren Boden deckt; nur das erste Bild einer Fahrt darf alles auf einmal rechnen.
{
  const { Trip, J } = await import('../src/game/trip.js');
  const { NavModel } = await import('../src/map/navroute.js');
  const { NaviScreen, FOG_Y, TILT, FOCAL, exitButton } = await import('../src/map/navview.js');
  const { findPlace } = await import('../src/map/graph.js');
  const keep = { O: globalThis.OffscreenCanvas, P: globalThis.Path2D, create: Warp.create };
  const nop = () => {};
  const ctxOf = (canvas) =>
    new Proxy({ canvas }, {
      get: (t, k) => (k in t ? t[k] : k === 'measureText' ? (s) => ({ width: String(s).length * 9 }) : k === 'createLinearGradient' ? () => ({ addColorStop: nop }) : nop),
      set: (t, k, v) => ((t[k] = v), true),
    });
  globalThis.OffscreenCanvas = class { constructor(w, h) { this.width = w; this.height = h; } getContext() { return ctxOf(this); } };
  globalThis.Path2D = class {};
  for (const k of ['moveTo', 'lineTo', 'closePath', 'quadraticCurveTo', 'bezierCurveTo', 'arc', 'ellipse', 'rect']) globalThis.Path2D.prototype[k] = nop;
  const up = [0, 0];
  // je Bild prüft die Attrappe, was der Shader rechnen würde: Bildpunkt → Boden → Ausschnitt muss dort landen, wo
  // TiltView.toWorld den Kartenpunkt sieht
  let cur = null;
  let worstWarp = 0;
  const probe = (cam, L) => {
    if (!cur || res.frames % 25) return;
    const tv = cur.tv;
    for (const [i, l] of L.entries()) {
      const lv = cur.painter.lv[i];
      if (!l || !lv) continue;
      for (const [x, y] of [[10, 560], [326, 397], [640, 250], [200, 170]]) {
        const u = cam.oy - y;
        const den = cam.c - u * cam.k;
        const gz = u / den;
        const gx = ((x - cam.ox) * cam.c) / den;
        const w = tv.toWorld(x, y, [0, 0]);
        const e = Math.hypot(l.p0[0] + l.a[0] * gx + l.b[0] * gz - (w[0] - lv.x0) * lv.kc, l.p0[1] + l.a[1] * gx + l.b[1] * gz - (w[1] - lv.y0) * lv.kc);
        worstWarp = Math.max(worstWarp, e);
      }
    }
  };
  // die Stücke je Ausschnitt; von der Reserve dazu, was ein Stück strichelt und an Kreisen setzt (n)
  const stuecke = [0, 0];
  const zaehle = (i, n, bare, ferry) => {
    stuecke[i]++;
    if (i === 0) return;
    flat[bare ? 'bare' : 'full']++;
    flat[bare ? 'lines' : 'fullLines'] += n;
    if (bare && ferry) flat.ferryBare++;
  };
  const buecher = [];
  Warp.create = () => {
    const buch = buchWarp();
    const W = buch.warp;
    const { fertig } = W;
    W.fertig = (i) => ((up[i] += 1), fertig.call(W, i));
    W.draw = (cam, ps, L) => (probe(cam, L), { width: 1, height: 1 });
    buecher.push(buch);
    return W;
  };
  const res = { frames: 0, map: 0, reserveOnly: 0, uncovered: 0, blocked: 0, hop: 0, verdeckt: 0 };
  // Überblick nach einem neuen Ziel (Besitzer, 17.12.2026: „Das Navi sieht oft nicht so schön aus“ – weiße Flecken und
  // breite unscharfe Bänder, bis die scharfe Karte nach gut drei Sekunden stand): je Überblick die Bilder, bis der
  // vordere Ausschnitt in der Stufe der Ansicht den Boden deckt, und wie viele vordere Ausschnitte dafür begannen; die
  // Stücke der Reserve ohne Linien und Punkte (bare: kein stroke, kein arc), außer vor und auf einer Überfahrt
  const ovs = [];
  const flat = { bare: 0, full: 0, lines: 0, fullLines: 0, ferryBare: 0 };
  const TRANSIT = { faehre: true, zug: true, flug: true }; // (Handlungen vor einer Überfahrt, wie TRANSIT_TURN in navview.js)
  const W = 1024 - 372;
  const H = 640 - 64;
  // targets: alle 450 Bilder ein neues Navi-Ziel aus dieser Liste (die Karte ist nur noch im Überblick nach einem neuen
  // Ziel und auf Überfahrten zu sehen, sonst die Nahansicht)
  // zwischen: so viele Bilder zeigt das Spiel zwischen zwei Zeichnungen des Bildschirms (CenterScreen.update ohne Zustand:
  // navi.voraus), mit 60 Bildern je Sekunde drei; takt zählt dann die Stücke darin und in den Zeichnungen selbst
  const takt = { zeichnen: 0, voraus: 0, hoechstens: 0 };
  const drive = (target, seed, frames, before, each, targets = [], zwischen = 0) => {
    let s0 = seed;
    const trip = new Trip({ rng: () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647) });
    const nav = new NavModel(trip);
    trip.setTarget(findPlace(target));
    const navi = new NaviScreen();
    navi.budget = 0;
    cur = navi;
    const P = navi.painter;
    P.vorwaermen(); // (wie beim Laden)
    let tiles = 0;
    let jobs0 = 0;
    const rs = P.renderStatic.bind(P);
    P.renderStatic = (...a) => {
      tiles++;
      let n = 0;
      const c = a[0];
      a[0] = new Proxy(c, {
        get: (t, k) => (k === 'stroke' || k === 'arc' ? (...q) => (n++, c[k](...q)) : c[k]),
        set: (t, k, v) => ((c[k] = v), true),
      });
      rs(...a);
      // (es entsteht immer nur ein Ausschnitt: der, dessen Stücke begonnen sind)
      zaehle(P.jobs[1]?.next ? 1 : 0, n, !!a[10], !!nav.hop || !!TRANSIT[nav.instruction().turn]);
    };
    let job = null; // der letzte vordere Ausschnitt im Bau
    let ov = null;
    let before0 = null;
    const st = { dark: false, nav: { model: nav, bidder: '', bid: '', clockMin: 600, visible: true, visited: {} } };
    let x = J.L0;
    let drawn = 0;
    for (let i = 0; i < 200000 && drawn < frames; i++) {
      const sec = trip.section;
      const sp = sec.kind === 'stadt' ? 13 : sec.kind === 'ab' ? 36 : sec.kind === 'land' ? 24 : 20;
      const s = trip.s + sp / 15;
      if (sec.kind === 'ab') {
        const f = sec.fork;
        if (f && !f.taken && f.s - s < J.decel - 20) x = trip.planFor(f) === 'exit' ? J.L0 : 5.625;
        else if (s - sec.s0 > J.accel) x = 5.625;
      } else x = J.L0;
      const p0 = trip.profile(s);
      x = Math.min(Math.max(x, p0.xmin), p0.xmax);
      trip.update(s, x);
      nav.update(1 / 15);
      if (before && before(nav)) continue;
      before = null;
      if (targets.length && drawn > 0 && drawn % 450 === 0) trip.setTarget(findPlace(targets[(drawn / 450 - 1) % targets.length]));
      const t0 = tiles;
      const j0 = jobs0;
      if (each) each(navi);
      const vorn0 = stuecke[0];
      navi.draw(ctxOf({ width: 1024, height: 640 }), 0, 0, W, H, st, 1 / 15);
      if (P.jobs[0] && P.jobs[0] !== job) jobs0++;
      job = P.jobs[0];
      if (drawn > 0) takt.zeichnen += tiles - t0;
      for (let k = 0; k < zwischen; k++) {
        const t1 = tiles;
        navi.voraus();
        takt.voraus += tiles - t1;
        takt.hoechstens = Math.max(takt.hoechstens, tiles - t1);
      }
      // (deckt die Nahansicht die Karte ganz, entsteht nur die Reserve)
      if (drawn > 0 && navi.closeW >= 1) res.verdeckt += stuecke[0] - vorn0;
      if (drawn++ > 0 && tiles - t0 > 1) {
        res.blocked++;
        if (process.env.MAPTEST_DEBUG) console.log('blocked', drawn, navi.ov, Math.exp(navi.logK).toFixed(2), nav.hop ? 'hop' : '', navi.closeW.toFixed(2), P.lv.map((l) => l && l.b), JSON.stringify(navi.tv.bounds(16, FOG_Y[0] + 28).map(Math.round)), JSON.stringify(P.lv.map((l) => l && [l.x0, l.y0, l.x1, l.y1].map(Math.round))), JSON.stringify(P.jobs.map((j) => j && [j.b, j.next])));
      }
      res.frames++;
      if (nav.hop) res.hop++;
      if (navi.ov === 'out' && drawn > 1) {
        if (!ov || ov.start !== navi.ovStart) {
          ov = { start: navi.ovStart, frames: 0, sharp: -1, jobs: j0, done: -1 };
          ovs.push(ov);
          before0 = P.lv[0];
        }
        ov.frames++;
        const l = P.lv[0];
        if (ov.done < 0 && l !== before0) ov.done = ov.frames;
        const fbox = navi.tv.bounds(16, FOG_Y[0] + 12);
        if (ov.sharp < 0 && l && Math.abs(Math.log2(navi.tv.view.scale) * 2 - l.b) <= 0.75 && fbox[0] >= l.x0 && fbox[1] >= l.y0 && fbox[2] <= l.x1 && fbox[3] <= l.y1) {
          ov.sharp = ov.frames;
          ov.jobs = jobs0 - ov.jobs;
        }
      } else ov = null;
      if (navi.closeW >= 1 || drawn === 1) continue;
      res.map++;
      const box = navi.tv.bounds(16, FOG_Y[0] + 12);
      const m = Math.max(box[2] - box[0], box[3] - box[1]) * 0.02;
      const covers = (c) => !!c && box[0] >= c.x0 - m && box[1] >= c.y0 - m && box[2] <= c.x1 + m && box[3] <= c.y1 + m;
      if (!covers(P.lv[0]) && !covers(P.lv[1])) res.uncovered++;
      else if (!covers(P.lv[0])) res.reserveOnly++;
    }
  };
  const ZIELE = ['Kassel', 'Bremen', 'Fulda', 'Lübeck', 'Hannover', 'Göttingen', 'Hamburg'];
  drive('Hamburg', 3, 6000, null, null, ZIELE);
  // Fähre Kiel–Oslo: ab 3 km vor dem Terminal mit Bild, über die Überfahrt hinweg (Hinauszoomen auf ihren Maßstab)
  drive('Oslo', 3, 1800, (nav) => !(nav.instruction().turn === 'faehre' && nav.instruction().dist < 3000));
  ok(res.map > 500 && res.hop > 40, 'schräge Karte: zu wenig Kartenbilder/Überfahrt geprüft ' + JSON.stringify(res));
  ok(res.uncovered === 0, 'schräge Karte: Boden ohne Ausschnitt ' + JSON.stringify(res));
  ok(res.blocked === 0, 'schräge Karte: ein Bild rechnete mehr als ein Stück ' + JSON.stringify(res));
  ok(res.reserveOnly > 0 && up[1] > 0, 'schräge Karte: Reserve nie gebraucht ' + JSON.stringify(res));
  ok(worstWarp > 0 && worstWarp < 1e-6, 'schräge Karte: Shader legt den Ausschnitt falsch (' + worstWarp + ' px)');
  console.log('  schräge Karte: ' + JSON.stringify({ ...res, uploads: up, shader: +worstWarp.toExponential(1) }));
  // jeder Überblick, der lange genug stand: scharf (vorn die Stufe der Ansicht, die den Boden deckt) nach höchstens 34
  // Bildern, mit höchstens einem Neubeginn – ein Ausschnitt hat höchstens 25 Stücke, je Bild eins; neu beginnt er nur,
  // wenn der Überblick der Fahrtrichtung folgt und sie sich in einer Rampe dreht. Vorher begann er beim Hinauszoomen auf
  // jeder halben Stufe neu: 10 von 11 Überblicken dieser Fahrt erst nach 40 bis 47 Bildern scharf oder gar nicht, mit
  // bis zu 58 Anläufen.
  const lang = ovs.filter((o) => o.frames >= 40);
  const slow = lang.filter((o) => o.sharp < 0 || o.sharp > 34 || o.jobs > 2);
  ok(lang.length >= 8, 'Überblick: zu wenige geprüft ' + JSON.stringify(ovs));
  ok(!slow.length, `Überblick: ${slow.length} von ${lang.length} erst spät scharf oder mit mehreren Anläufen, etwa ${JSON.stringify(slow.slice(0, 4))}`);
  ok(flat.bare > 20 && flat.lines === 0, 'Reserve des Überblicks mit Linien oder Punkten: ' + JSON.stringify(flat));
  ok(flat.full > 5 && flat.fullLines > 0 && flat.ferryBare === 0, 'Reserve vor und auf einer Überfahrt ohne Linien: ' + JSON.stringify(flat));
  const sharpN = lang.map((o) => o.sharp).sort((a, b) => a - b);
  console.log('  Überblick: ' + JSON.stringify({ n: lang.length, scharf: sharpN, anlaeufe: Math.max(...lang.map((o) => o.jobs)), reserve: flat }));
  ok(res.verdeckt === 0, `Navi: ${res.verdeckt} Stücke des vorderen Ausschnitts gemalt, während die Nahansicht die Karte ganz deckt`);
  // Mit 60 Bildern je Sekunde zeichnet der Bildschirm jedes vierte Bild neu, und genau dieses rechnet am längsten. Die
  // Stücke der Karte entstehen darum in den dreien dazwischen, je Bild eines (24.12.2026: Auf dem Laptop des Besitzers
  // kostete ein Stück 10 ms, und jedes fiel in das Bild, in dem der Bildschirm zeichnet; dazu stockte die Fahrt mit jedem neuen Ziel).
  // Der Überblick steht so auch früher scharf: 25 Stücke in neun Zeichnungen statt in 25.
  {
    const bisher = ovs.length;
    Object.assign(takt, { zeichnen: 0, voraus: 0, hoechstens: 0 });
    drive('Hamburg', 3, 450 * 6, null, null, ZIELE, 3);
    const da = (l) => l.filter((o) => o.frames >= 40).map((o) => o.done).sort((a, b) => a - b);
    const [einzeln, dazwischen] = [da(ovs.slice(0, bisher)), da(ovs.slice(bisher))];
    ok(takt.voraus > 100 && takt.zeichnen === 0 && takt.hoechstens === 1, 'Navi bei 60 Bildern je Sekunde: Stücke fallen in die Bilder, in denen der Bildschirm zeichnet, oder mehrere in eines: ' + JSON.stringify(takt));
    ok(dazwischen.length >= 4 && dazwischen[0] > 0 && dazwischen.at(-1) <= 12, 'Navi bei 60 Bildern je Sekunde: der vordere Ausschnitt des Überblicks ist erst spät fertig ' + JSON.stringify(dazwischen));
    console.log('  Navi bei 60 Bildern je Sekunde: ' + JSON.stringify({ ...takt, fertig: dazwischen, vorher: einzeln }));
  }
  // fehlt mitten im Bau des vorderen Ausschnitts die Reserve, geht sie vor; er beginnt danach von vorn, denn beide entstehen
  // in derselben Textur
  let unterbrochen = 0;
  drive('Hamburg', 3, 900, null, ({ painter: P }) => {
    if (P.jobs[0]?.next < 9 || P.jobs[1] || unterbrochen || !P.jobs[0]) return;
    unterbrochen = P.jobs[0].next;
    P.lv[1] = null;
  }, ZIELE, 3);
  const texturen = buecher.map((b) => [b.angelegt, b.falsch, b.luecken].join('/'));
  ok(unterbrochen > 0 && texturen.length === 4 && texturen.every((t) => t === '3/0/0'), `Navi-Texturen je Fahrt (angelegt/Stücke in eine gezeigte/unvollständig gezeigt): ${texturen} statt je 3/0/0, unterbrochen nach ${unterbrochen}`);
  // WebGL verloren (Hintergrund, Neustart der GPU) und wiederhergestellt: erst flach, dann wieder schräg, mit neu
  // hochgeladenen Ausschnitten (die Texturen sind nach der Wiederherstellung leer)
  {
    let n = 0;
    const lost = {};
    drive('Hamburg', 3, 6000, null, (navi) => {
      if (navi.closeW >= 1) return;
      const { melde } = buecher.at(-1);
      n++;
      if (n === 50) melde.webglcontextlost({ preventDefault: nop });
      if (n === 60) {
        lost.tilt = navi.tilt;
        melde.webglcontextrestored();
        lost.up = up[0];
      }
      if (n === 70) Object.assign(lost, { back: navi.tilt, after: up[0] - lost.up });
    }, ZIELE);
    ok(n >= 70 && lost.tilt === false && lost.back === true && lost.after > 0, 'schräge Karte nach verlorenem WebGL: ' + JSON.stringify({ n, ...lost }));
  }
  // Überblick nach einem neuen Ziel, dessen Route nicht ganz ins Bild passt (ein Ziel weit weg): Die Karte dreht so,
  // dass die Route vom Auto aus möglichst weit im Bild bleibt – liegt das Ziel hinter dem Wagen, also mit dem Ziel nach
  // oben (Prüfung des Navis, 16.12.2026: bei Berlin als neuem Ziel auf der A66 Richtung Westen blieb die Fahrtrichtung
  // oben, der Überblick zeigte Paris und die Route lief unten aus dem Bild). Geprüft ab 2 s nach dem neuen Ziel (dann
  // ist die Drehung durch), bis der Überblick zurückgeht; „hinter dem Wagen“ heißt: beim neuen Ziel.
  {
    let nav = null;
    const ov = { starts: 0, whole: 0, far: 0, behind: 0, frames: 0, worst: 1 };
    let last = null;
    let behind = false;
    const dirT = () => {
      const P = nav.route.line.pts;
      return Math.atan2(P[P.length - 1] - nav.pose.y, P[P.length - 2] - nav.pose.x);
    };
    drive('Frankfurt am Main', 3, 450 * 11, (q) => ((nav = q), false), (navi) => {
      if (navi.ov !== 'out' || !nav.route) return;
      const phiH = Math.atan2(nav.pose.dy, nav.pose.dx);
      if (navi.ovStart !== last) {
        last = navi.ovStart;
        ov.starts++;
        if (navi.ovFits) ov.whole++;
        else ov.far++;
        behind = !navi.ovFits && Math.cos(dirT() - phiH) < 0;
        if (behind) ov.behind++;
        if (process.env.MAPTEST_DEBUG) console.log('Überblick', places[nav.trip.target].name, 'passt', navi.ovFits, 'cos', Math.cos(dirT() - phiH).toFixed(2), 'phi', navi.ovPhi, 'y', navi.ovY);
      }
      if (!behind || navi.t - navi.ovStart < 2) return;
      ov.frames++;
      // die Richtung oben im Bild: Fahrtrichtung plus Drehung der Karte
      ov.worst = Math.min(ov.worst, Math.cos(dirT() - (phiH + navi.phiOff)));
    }, ['Paris', 'Wien', 'Amsterdam', 'Prag', 'Mailand', 'Kopenhagen', 'Brüssel', 'Warschau', 'Marseille', 'Hamburg']);
    ok(ov.starts >= 10 && ov.whole > 0 && ov.behind >= 3 && ov.frames > 60, 'Überblick bei fernem Ziel: zu wenig geprüft ' + JSON.stringify(ov));
    ok(ov.worst > 0.9, 'Überblick bei fernem Ziel hinter dem Wagen: das Ziel liegt nicht oben ' + JSON.stringify(ov));
    console.log('  Überblick bei fernem Ziel: ' + JSON.stringify({ ...ov, worst: +ov.worst.toFixed(3) }));
  }
  // Ein fertiger vorderer Ausschnitt hält eine Weile (22.12.2026, Dauerfahrt der CI: 26 statt 9 Minuten). In den Proben
  // steht die Uhr, dort ist er noch im selben Bild fertig. Läuft der Boden schnell durch und zoomt die Karte gerade
  // hinaus, sind fünf Stücke je Seite knapp: Der Vorlauf schob den Ausschnitt weiter, als drawTilted am anderen Rand
  // duldet, und er begann in jedem Bild neu (Rampe hinter einer kurzen Autobahnkante). Acht Richtungen, langsam bis
  // schnell; erst 40 Bilder näher, dann im Maßstab der Fahrt.
  {
    const v = { bilder: 0, ausschnitte: 0, reihe: 0 };
    for (const k of [2256, 13321]) for (const tempo of [0.5, 1.5, 3, 5, 7, 10, 14, 20]) for (let g = 7; g < 360; g += 45) {
      const P = new MapPainter({ theme: 'light', look: 'navi' });
      P.renderStatic = nop;
      let neu = 0;
      const tj = P.tiltJob.bind(P);
      P.tiltJob = (...q) => (neu++, tj(...q)); // (ohne Reserve sind es nur vordere)
      const tv = new TiltView(new View(), new Persp());
      tv.cam.set(W / 2, H * 0.79, TILT, FOCAL);
      const a = (g * Math.PI) / 180;
      let reihe = 0;
      for (let i = 0; i < 300; i++) {
        const weg = (tempo * i) / k;
        tv.view.set(500 + Math.cos(a) * weg, 250 + Math.sin(a) * weg, i < 40 ? k * 1.23 : k, -Math.PI / 2 - a, W, H, W / 2, H * 0.79);
        neu = 0;
        P.drawTilted(null, tv, { yTop: FOG_Y[0] - 4, budget: Infinity });
        v.bilder++;
        v.ausschnitte += neu;
        reihe = neu ? reihe + 1 : 0;
        v.reihe = Math.max(v.reihe, reihe);
      }
    }
    ok(v.reihe <= 2 && v.ausschnitte > 100 && v.ausschnitte < v.bilder * 0.05, 'schräge Karte: ein fertiger Ausschnitt begann gleich wieder neu ' + JSON.stringify(v));
    console.log('  Vorderer Ausschnitt: ' + JSON.stringify(v));
  }
  // Die Zeichen am Straßenrand gezeichnet (navview.js drawPois; Besitzer, 16.12.2026: „Ich hätte gerne jeden Brunnen,
  // jede Ladesäule und jeden Kaugummiautomaten im Navi“, und 17.12.2026: „Es sollten nur Brunnen ins Navi kommen, wo
  // Brunnen TV möglich ist“): Fahrten mit dem echten NaviScreen von Erlensee nach Hanau, von Dortmund nach Bochum
  // (Automat, Ladeparks an der Autobahn), mit geplantem Ladestopp in Bochum, von Hamburg durch die Brunnenallee der
  // Modellstadt (52 Brunnen in der Welt, im Navi nur die Fahne im Zielbrunnen), von Gründau durch Fulda und von
  // Elend durch Torfhaus (der Brunnen eines Orts auf dem Weg). In jedem Bild der Nahansicht: Kein Zeichen liegt auf
  // einem anderen, auf einer anderen Marke (Fahne, Halt, Ausfahrt, Ortsname) oder auf dem Auto, keins ragt unter
  // Ansage, Karte unten oder aus dem Bild, jedes steht außen neben seinem Punkt (nie zur Straße hin), und keins geht
  // verloren: Jedes Zeichen der Szene im Bild ist ein Zeichen, zählt in einem mit oder bleibt als Punkt. Gleiche
  // Zeichen tun sich nur noch selten zusammen (je Ort steht höchstens eins jeder Art), gezählt wird es trotzdem.
  {
    const { setTownLayout } = await import('../src/map/roadahead.js');
    const { naviLayout } = await import('../src/world/xxl/towns.js');
    const plaene = await townPlans();
    setTownLayout((trip, sec) => naviLayout(sec, plaene.of(sec)));
    const z = { frames: 0, badges: 0, brunnen: 0, lade: 0, kaugummi: 0, groups: 0, moved: 0, dots: 0, halt: 0 };
    const bad2 = [];
    const circleHits = (b, r) => Math.hypot(Math.max(r[0] - b.x, 0, b.x - r[2]), Math.max(r[1] - b.y, 0, b.y - r[3])) < b.r - 0.5;
    for (const [from, to, post] of [['Erlensee', 'Hanau', false], ['Dortmund', 'Bochum', false], ['Dortmund', 'Bochum', true], ['Hamburg', 'SkylineTV-LIVE-Stadt', false], ['Gründau', 'Petersberg', false], ['Elend', 'Gifhorn', false]]) {
      const sp = findPlace(from);
      let s0 = 11;
      const trip = new Trip({ start: places[sp].node, place: sp, rng: () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647) });
      const nav = new NavModel(trip);
      trip.setTarget(findPlace(to));
      if (post) trip.setPost(findPlace(to));
      const navi = new NaviScreen();
      navi.budget = 0;
      const st = { dark: false, nav: { model: nav, bidder: '', bid: '', clockMin: 600, visible: true, visited: {} } };
      let x = J.L0;
      const fail2 = (msg) => bad2.length < 8 && bad2.push(`${from} → ${to}${post ? ' mit Ladestopp' : ''}, ${Math.round(trip.s)} m: ${msg}`);
      for (let i = 0; i < 60000 && trip.target >= 0; i++) {
        const sec = trip.section;
        // nur wo ein Ort oder Ladepark im Bild liegen kann, Bild für Bild (sonst große Schritte ohne Bild)
        const near = trip.paths().some(({ path: p, role }) => role !== 'ghost' && p.sections.some((c) => (c.kind === 'stadt' || c.kind === 'park') && c.s1 > trip.s - 100 && c.s0 < trip.s + 2500));
        const sp2 = near ? (sec.kind === 'stadt' ? 13 : sec.kind === 'ab' ? 36 : 24) : 300;
        const s = trip.s + sp2 / 15;
        if (sec.kind === 'ab') {
          const f = sec.fork;
          if (f && !f.taken && f.s - s < J.decel - 20) x = trip.planFor(f) === 'exit' ? J.L0 : 5.625;
          else if (s - sec.s0 > J.accel) x = 5.625;
        } else x = J.L0;
        const p0 = trip.profile(s);
        x = Math.min(Math.max(x, p0.xmin), p0.xmax);
        trip.update(s, x);
        nav.update(1 / 15);
        if (!near) continue;
        navi.draw(ctxOf({ width: 1024, height: 640 }), 0, 0, W, H, st, 1 / 15);
        if (navi.closeW < 1) continue;
        z.frames++;
        const B = navi.pois || [];
        const dots = navi.poiDots || [];
        const taken = navi.taken || [];
        const seen = navi.poiSeen || { all: 0, faded: 0 };
        if (B.reduce((a, b) => a + b.n, 0) + dots.length + seen.faded !== seen.all) fail2(`Zeichen verloren (${seen.all} in der Szene, ${B.length} gezeichnet, ${dots.length} Punkte)`);
        const carY = H * navi.carY;
        const car = [W / 2 - 34, carY - 30, W / 2 + 34, carY + 26];
        // am geplanten Halt der grüne Kreis, kein Zeichen der Ladesäule daneben
        if (taken.some((r) => r.type === 'park')) {
          z.halt++;
          if (B.some((b) => b.type === 'lade' && b.key === 'l' + trip.cur.sections.find((c) => c.kind === 'stadt' && c.place === trip.post)?.id)) fail2('am geplanten Halt auch das Zeichen der Ladesäule');
        }
        for (const [i, b] of B.entries()) {
          z.badges++;
          z[b.type]++;
          if (b.n > 1) z.groups++;
          if (b.slot > 0) z.moved++;
          for (const c of B.slice(i + 1)) if (Math.hypot(b.x - c.x, b.y - c.y) < b.r + c.r - 0.5) fail2(`${b.type} liegt auf ${c.type}`);
          if (taken.some((r) => circleHits(b, r))) fail2(`${b.type} liegt auf einer Marke`);
          if (circleHits(b, car)) fail2(`${b.type} liegt auf dem Auto`);
          if (b.y - b.r < navi.top || b.y + b.r > H - 56 - 3 || b.x - b.r < 1 || b.x + b.r > W - 1) fail2(`${b.type} ragt unter Ansage oder Karte oder aus dem Bild (${b.x.toFixed(0)}, ${b.y.toFixed(0)})`);
          if ((b.x - b.ax) * b.ux + (b.y - b.ay) * b.uy <= 0) fail2(`${b.type} steht zur Straße hin statt außen neben seinem Punkt`);
        }
        z.dots += dots.length;
      }
      if (trip.target >= 0) fail2('Ziel nicht erreicht');
    }
    setTownLayout(null);
    plaene.done();
    ok(!bad2.length, 'Zeichen am Straßenrand: ' + bad2.join(' | '));
    ok(z.frames > 1000 && z.brunnen > 300 && z.lade > 200 && z.kaugummi > 100 && z.moved > 50 && z.dots > 50 && z.halt > 50, 'Zeichen am Straßenrand: zu wenig geprüft ' + JSON.stringify(z));
    console.log('  Zeichen am Straßenrand im Navi: ' + JSON.stringify(z));
  }

  // Flüsse im Navi (Besitzer, 16.12.2026, auf der A45 vor Wetzlar: „Diese blauen Striche sehen seltsam aus“, und in der
  // Kurve der A3 vor Erlangen: „Auch hier sind seltsame blaue Striche“): Das Wasser unter einer Brücke reicht so weit wie
  // in der Welt (bis BRIDGE.reach; vorher brach es 900 m neben der Straße mitten im Bild gerade ab) und läuft vor einer
  // fremden Straße rund zu wie dort (bridgeplan.js waterEnd). Im Navi liegt es starr wie auf einer Karte – gerade und
  // überall gleich breit, auch wo die Nahansicht die Straße biegt (vorher Keile über dem Land) –, keine andere Fahrbahn
  // läuft jenseits der Brücke durch sein Wasser, und sein Name steht auf ihm: auf der Achse des Wassers, mit Luft zu jeder
  // Fahrbahn, auf keiner Marke und keinem Zeichen, nicht unter Ansage oder Karte unten. Seit dem 17.12.2026 (Besitzer,
  // zur Regnitz vor Veitsbronn: „Ok, es gibt doch noch seltsame blaue Linien“; seine Wahl: „An der Brücke, weich
  // auslaufend“) zeigt das Navi davon nur das Stück an der Brücke: dort deckend, zu den Seiten weich bis ganz aus
  // (RIVER_FADE) – kein Wasser endet deckend, keins ist weiter als die Blende zu sehen, der Name steht im deckenden Teil;
  // ebenso der Fluss eines Orts und die Arme eines Flusses neben der Straße. Fahrten Hanau → Wetzlar (A45: Nidder, Nidda, Wetter), Nürnberg → Dettelbach (A3 bei
  // Erlangen: Regnitz, Aisch), Frankfurt → Würzburg (Main) und Hanau → Frankfurt (Main im Ort).
  {
    const { riverOutline } = await import('../src/map/roadahead.js');
    const { BRIDGE } = await import('../src/map/crossings.js');
    const { waterEnd, bridgesOf, STATIONS, stationOf } = await import('../src/world/xxl/bridgeplan.js');
    const { RIVER_CLIP, RIVER_LABEL, RIVER_FADE, fadeCut } = await import('../src/map/navview.js');
    // die Linie der Straße wie in der Welt, mit ihren Kurven (course.preview, wie im K2-Block): Erst dort zog die Biegung
    // der Nahansicht das Wasser zu Keilen
    const { setRoadAhead } = await import('../src/map/roadahead.js');
    const { Course, MapPlanner } = await import('../src/game/course.js');
    const Gr = await import('../src/map/graph.js');
    const shapes = await import('../src/map/shapes.js');
    const { sectionWater } = await import('../src/map/crossings.js');
    // der Umriss allein: ganz bis BRIDGE.reach, oder vor Xe rund zu wie in der Welt
    const br = { half: 20, edge: 20 + 9 + 34 };
    const full = riverOutline(br, [BRIDGE.reach, BRIDGE.reach, 33]);
    ok(full[0] === -BRIDGE.reach && full[full.length - 2] === BRIDGE.reach && full.every((v, i) => i % 2 === 0 || v === br.half), 'Flüsse: das Wasser reicht nicht gleich breit bis ' + BRIDGE.reach + ' m');
    for (const [Xe, cap] of [[1300, 33], [400, 33], [160, 33], [60, 33], [70, 50]]) {
      const o = riverOutline(br, [Xe, BRIDGE.reach, cap]);
      const e = waterEnd(br, Xe, cap);
      // links: von der Spitze (−(Xs + a), Breite 0) nach innen, ab Xs in voller Breite bis zur Straße
      let mono = true;
      for (let i = 2; i < o.length && o[i] <= 0; i += 2) {
        if (o[i] <= o[i - 2] || o[i + 1] < o[i - 1] - 1e-9) mono = false;
        if (-o[i] <= e.Xs + 1e-9 && o[i + 1] !== br.half) mono = false;
      }
      ok(Math.abs(o[0] + e.Xs + e.a) < 1e-9 && o[1] < 1e-6 && -o[0] <= Xe && e.Xs > 0 && mono, `Flüsse: rundes Ende bei ${Xe} m (Kappen ${cap} m) nicht wie in der Welt: ${o.slice(0, 8).map((v) => v.toFixed(1))}`);
    }
    // so kurz wird es höchstens: bis zur ersten Stützstelle unter den Kappen hervor (wie die Welt), nie bis an die Straße
    for (const cap of [0, 14, 33.2, 34, 61, 120]) {
      const n = stationOf(-50, cap);
      const e = waterEnd(br, STATIONS[n], cap);
      ok(STATIONS[n] >= cap && STATIONS[n] >= STATIONS[1] && e.Xs >= 0 && stationOf(5000, cap) === STATIONS.length - 1, `Flüsse: kürzestes Wasser bei Kappen ${cap} m: bis ${STATIONS[n]} m, rund ab ${e.Xs.toFixed(1)} m`);
    }
    // die Blende (Besitzer, 17.12.2026, zur Regnitz an der Brücke vor Veitsbronn: „Ok, es gibt doch noch seltsame blaue
    // Linien“ – das Wasser lief als dünner Strich bis 1,5 km über das Land oder hörte mitten im Feld auf; seine Wahl: „An
    // der Brücke, weich auslaufend“): an der Brücke deckend, nach außen weich bis ganz aus, nie länger als die Blende
    // oder die Welt, an ihren Grenzen ohne Sprung
    const fadeLim = (half) => Math.max(RIVER_FADE.end, RIVER_FADE.wideEnd * half);
    for (const [half, Xe] of [[20, BRIDGE.reach], [20, 160], [20, 60], [42, 1300], [95, BRIDGE.reach], [240, BRIDGE.reach]]) {
      const o = riverOutline({ half, edge: half + 9 + 34 }, [Xe, BRIDGE.reach, 33]);
      const X = o.filter((v, i) => i % 2 === 0);
      const C = fadeCut(X, o.filter((v, i) => i % 2 === 1), half);
      const n = C.X.length;
      const i0 = C.X.indexOf(0);
      let mono = true;
      let jump = 0;
      for (let i = 1; i < n; i++) {
        if (C.X[i] <= 0 ? C.al[i] < C.al[i - 1] - 1e-12 : C.al[i] > C.al[i - 1] + 1e-12) mono = false;
        jump = Math.max(jump, Math.abs(C.al[i] - C.al[i - 1]));
      }
      const msg = `Flüsse: Blende bei halber Breite ${half} m, links bis ${Xe} m (${JSON.stringify(C.fade.map((f) => f.map(Math.round)))})`;
      ok(i0 >= 0 && C.al[i0] === 1 && C.al[0] === 0 && C.al[n - 1] === 0 && mono, msg + ': an der Brücke nicht deckend, ein Ende hart oder nach außen nicht fallend');
      ok(-C.X[0] <= Math.min(fadeLim(half), -X[0]) + 1e-9 && C.X[n - 1] <= Math.min(fadeLim(half), X[X.length - 1]) + 1e-9, msg + ': länger als die Blende oder die Welt');
      ok(jump < 0.3, msg + `: Deckkraft springt um ${jump.toFixed(2)} zwischen zwei Stützstellen`);
    }
    // Abstand einer Strecke zu einem Viereck (Bodenpunkte), 0: sie schneidet es oder liegt darin
    const inQuad = (px, py, Q) => {
      let sg = 0;
      for (let k = 0; k < 4; k++) {
        const ax = Q[k * 2];
        const ay = Q[k * 2 + 1];
        const bx = Q[((k + 1) % 4) * 2];
        const by = Q[((k + 1) % 4) * 2 + 1];
        const c = Math.sign((bx - ax) * (py - ay) - (by - ay) * (px - ax));
        if (c && sg && c !== sg) return false;
        sg = sg || c;
      }
      return true;
    };
    const segDist = (ax, ay, bx, by, cx, cy, dx, dy) => {
      const pt = (px, py, x0, y0, x1, y1) => {
        const vx = x1 - x0;
        const vy = y1 - y0;
        const l2 = vx * vx + vy * vy;
        const t = l2 > 1e-12 ? Math.min(Math.max(((px - x0) * vx + (py - y0) * vy) / l2, 0), 1) : 0;
        return Math.hypot(px - x0 - vx * t, py - y0 - vy * t);
      };
      const side = (x0, y0, x1, y1, px, py) => (x1 - x0) * (py - y0) - (y1 - y0) * (px - x0);
      if (side(ax, ay, bx, by, cx, cy) * side(ax, ay, bx, by, dx, dy) < 0 && side(cx, cy, dx, dy, ax, ay) * side(cx, cy, dx, dy, bx, by) < 0) return 0;
      return Math.min(pt(ax, ay, cx, cy, dx, dy), pt(bx, by, cx, cy, dx, dy), pt(cx, cy, ax, ay, bx, by), pt(dx, dy, ax, ay, bx, by));
    };
    const quadDist = (ax, ay, bx, by, Q) => {
      if (inQuad(ax, ay, Q) || inQuad(bx, by, Q)) return 0;
      let m = Infinity;
      for (let k = 0; k < 4; k++) m = Math.min(m, segDist(ax, ay, bx, by, Q[k * 2], Q[k * 2 + 1], Q[((k + 1) % 4) * 2], Q[((k + 1) % 4) * 2 + 1]));
      return m;
    };
    const fl = { frames: 0, waters: 0, rigid: 0, bent: 0, ended: 0, faded: 0, town: 0, arms: 0, labels: 0, inWater: 0, names: new Set() };
    // Befunde je Art: wie oft, und die ersten zwei mit Ort
    const bad3 = new Map();
    const { riverOfSec } = await import('../src/map/rivers.js');
    const { bandsOf } = await import('../src/world/xxl/bandplan.js');
    for (const [from, to] of [['Hanau', 'Wetzlar'], ['Nürnberg', 'Dettelbach'], ['Frankfurt am Main', 'Würzburg'], ['Hanau', 'Frankfurt am Main']]) {
      const sp = findPlace(from);
      let s0 = 11;
      const trip = new Trip({ start: places[sp].node, place: sp, rng: () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647) });
      const nav = new NavModel(trip);
      trip.setTarget(findPlace(to));
      const course = new Course({ planner: new MapPlanner({ graph: Gr, shapes, water: sectionWater }) });
      setRoadAhead((t, s, dMax) => course.preview(t, s, dMax));
      const navi = new NaviScreen();
      navi.budget = 0;
      const st = { dark: false, nav: { model: nav, bidder: '', bid: '', clockMin: 600, visible: true, visited: {} } };
      let x = J.L0;
      const fail3 = (kind, msg) => {
        const l = bad3.get(kind) || Object.assign([], { n: 0 });
        l.n++;
        if (l.length < 2) l.push(`${from} → ${to}, ${Math.round(trip.s)} m: ${msg}`);
        bad3.set(kind, l);
      };
      const o = [0, 0, 0];
      // die Blende im Bild: kein Wasser endet deckend, keins ist weiter als die Blende neben der Straße zu sehen, an der
      // Brücke ist es deckend, nach außen wird es nur blasser (ohne Blende – wie vorher – überall deckend)
      const checkFade = (wt, D) => {
        fl.faded++;
        const n = D.X.length;
        const al = D.al || D.X.map(() => 1);
        const lim = fadeLim(Math.max(...D.hs));
        if (al[0] > 1e-3 || al[n - 1] > 1e-3) fail3('hartes Ende', `${wt.name}: Wasser endet deckend (${al[0].toFixed(2)} | ${al[n - 1].toFixed(2)}) bei ${Math.round(D.X[0])} | ${Math.round(D.X[n - 1])} m`);
        let far = 0;
        for (let k = 0; k < n; k++) if (al[k] > 1e-3) far = Math.max(far, Math.abs(D.X[k]));
        if (far > lim + 1e-6) fail3('lange Linie', `${wt.name}: Wasser bis ${Math.round(far)} m neben der Straße zu sehen (Blende ${lim} m)`);
        let k0 = 0;
        for (let k = 1; k < n; k++) if (Math.abs(D.X[k]) < Math.abs(D.X[k0])) k0 = k;
        if (al[k0] < 1) fail3('an der Brücke blass', `${wt.name}: Wasser an der Straße nur ${al[k0].toFixed(2)} deckend`);
        for (let k = 1; k < n; k++) {
          if (D.X[k] <= 0 ? al[k] < al[k - 1] - 1e-9 : al[k] > al[k - 1] + 1e-9) {
            fail3('Blende springt', `${wt.name}: Wasser wird bei ${Math.round(D.X[k])} m nach außen wieder deckender`);
            break;
          }
        }
      };
      // die Arme eines Flusses neben der Straße (weg von ihr): dieselbe Blende, die Strecke an der Straße deckend
      const checkArms = (wt, D) => {
        if (!D.arms) {
          fail3('Arm ohne Blende', `${wt.name}: Fluss neben der Straße ohne Blende`);
          return;
        }
        const lim = fadeLim(wt.half);
        for (const A of D.arms) {
          if (!A) continue;
          fl.arms++;
          const m = A.st.length;
          if (A.al[m - 1] > 1e-3) fail3('hartes Ende', `${wt.name}: Arm endet deckend ${Math.round(A.st[m - 1])} m neben der Straße`);
          let far = 0;
          for (let k = 0; k < m; k++) if (A.al[k] > 1e-3) far = Math.max(far, A.st[k]);
          if (far > lim + 1e-6) fail3('lange Linie', `${wt.name}: Arm bis ${Math.round(far)} m neben der Straße zu sehen (Blende ${lim} m)`);
          if (A.al[0] < 1) fail3('an der Brücke blass', `${wt.name}: Arm an der Straße nur ${A.al[0].toFixed(2)} deckend`);
          for (let k = 1; k < m; k++) {
            if (A.al[k] > A.al[k - 1] + 1e-9 || A.st[k] < A.st[k - 1]) {
              fail3('Blende springt', `${wt.name}: Arm wird bei ${Math.round(A.st[k])} m nach außen wieder deckender`);
              break;
            }
          }
        }
      };
      for (let i = 0; i < 80000 && trip.target >= 0; i++) {
        const sec = trip.section;
        // Bild für Bild nur, wo eine Brücke im Bild liegen kann
        const near = trip.paths().some(({ path: p, role }) => role !== 'ghost' && p.sections.some((c) => c.s1 > trip.s - 300 && c.s0 < trip.s + 2500 && (riverOfSec(c, places) || bridgesOf(c).some((b) => b.sc > trip.s - 300 && b.sc < trip.s + 2500) || bandsOf(c).some((bd) => bd.c1 > trip.s - 300 && bd.c0 < trip.s + 2500))));
        const sp2 = near ? (sec.kind === 'stadt' ? 13 : sec.kind === 'ab' ? 36 : 24) : 300;
        const s = trip.s + sp2 / 15;
        if (sec.kind === 'ab') {
          const f = sec.fork;
          if (f && !f.taken && f.s - s < J.decel - 20) x = trip.planFor(f) === 'exit' ? J.L0 : 5.625;
          else if (s - sec.s0 > J.accel) x = 5.625;
        } else x = J.L0;
        const p0 = trip.profile(s);
        x = Math.min(Math.max(x, p0.xmin), p0.xmax);
        trip.update(s, x);
        nav.update(1 / 15);
        course.fill(trip, trip.s, null, 1 / 15);
        if (!near) continue;
        navi.draw(ctxOf({ width: 1024, height: 640 }), 0, 0, W, H, st, 1 / 15);
        if (navi.closeW < 1 || !navi.lastClose) continue;
        fl.frames++;
        const { sc, roads } = navi.lastClose;
        for (const wt of sc.waters) {
          fl.waters++;
          const D = wt.drawn;
          if (!D || (wt.br && !D.X)) {
            fail3('Umriss', `${wt.name}: Wasser ohne Umriss`);
            continue;
          }
          if (D.X) checkFade(wt, D);
          if (wt.part) checkArms(wt, D);
          if (!wt.lin) continue;
          fl.rigid++;
          // biegt sich die eigene Straße an der Brücke (300 m davor gegen 300 m dahinter mehr als 3°)? Nur dort zog die
          // Biegung das Wasser früher zu Keilen
          const own = roads.find((it) => it.r === wt.road);
          if (own) {
            const dirAt = (dd) => {
              const p = own.r.pts;
              let j = 0;
              while (j + 3 < p.length && p[j + 2] < dd) j += 2;
              return Math.atan2(own.g[j + 2] - own.g[j], own.g[j + 3] - own.g[j + 1]);
            };
            const turn = dirAt(wt.lin[0] + 300) - dirAt(wt.lin[0] - 300);
            if (Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) > 0.05) fl.bent++;
          }
          const n = D.X.length;
          // gerade und gleich breit (Bodenpunkte): Achse = Mitte der Ufer, Breite = ihr Abstand
          const ax = (k) => (D.near[k * 2] + D.far[k * 2]) / 2;
          const ay = (k) => (D.near[k * 2 + 1] + D.far[k * 2 + 1]) / 2;
          const dx = ax(n - 1) - ax(0);
          const dy = ay(n - 1) - ay(0);
          const len = Math.hypot(dx, dy);
          let crooked = 0;
          let wMin = Infinity;
          let wMax = 0;
          for (let k = 0; k < n; k++) {
            crooked = Math.max(crooked, Math.abs((ax(k) - ax(0)) * dy - (ay(k) - ay(0)) * dx) / len);
            if (D.hs[k] !== wt.br.half) continue;
            const wd = Math.hypot(D.near[k * 2] - D.far[k * 2], D.near[k * 2 + 1] - D.far[k * 2 + 1]);
            wMin = Math.min(wMin, wd);
            wMax = Math.max(wMax, wd);
          }
          if (crooked > 0.5) fail3('krumm', `${wt.name}: Wasser krumm (${crooked.toFixed(2)} Bildpunkte neben der Geraden)`);
          if (wMax > wMin * 1.01 + 0.01) fail3('ungleich breit', `${wt.name}: Wasser nicht gleich breit (${wMin.toFixed(1)} … ${wMax.toFixed(1)} Bildpunkte)`);
          // (rund vor einer fremden Straße: so weit reichte es vor der Blende)
          if (Math.min(...(D.ext || [-Math.min(...D.X), Math.max(...D.X)])) < BRIDGE.reach - 1) fl.ended++;
          // jenseits des kürzesten Wassers, das die Welt zeigt (unter den Kappen der Brücke hervor bis zur nächsten
          // Stützstelle), läuft keine Fahrbahn durch das Wasser; die eigene kreuzt es an der Brücke
          const cap = STATIONS[stationOf(-1, wt.reach[2] ?? 0)] + 1;
          const zone = wt.br.half / Math.max(Math.abs(wt.br.cos), 0.2) + RIVER_CLIP.zone;
          const d0 = wt.lin[0];
          // die Vierecke des Wassers jenseits davon, je mit seinem Kasten: Ein Stück Fahrbahn, dessen Kasten (um die halbe
          // Breite größer) keinen davon berührt, liegt weiter als die halbe Breite weg (spart fast alle Abstände)
          const quads = [];
          const box = [Infinity, Infinity, -Infinity, -Infinity];
          for (let k = 0; k + 1 < n; k++) {
            if (Math.min(Math.abs(D.X[k]), Math.abs(D.X[k + 1])) <= cap) continue;
            const Q = [D.near[k * 2], D.near[k * 2 + 1], D.near[k * 2 + 2], D.near[k * 2 + 3], D.far[k * 2 + 2], D.far[k * 2 + 3], D.far[k * 2], D.far[k * 2 + 1]];
            const qb = [Math.min(Q[0], Q[2], Q[4], Q[6]), Math.min(Q[1], Q[3], Q[5], Q[7]), Math.max(Q[0], Q[2], Q[4], Q[6]), Math.max(Q[1], Q[3], Q[5], Q[7])];
            quads.push({ k, Q, qb });
            box[0] = Math.min(box[0], qb[0]);
            box[1] = Math.min(box[1], qb[1]);
            box[2] = Math.max(box[2], qb[2]);
            box[3] = Math.max(box[3], qb[3]);
          }
          const apart = (b, x0, y0, x1, y1, r) => Math.min(x0, x1) - r > b[2] || Math.max(x0, x1) + r < b[0] || Math.min(y0, y1) - r > b[3] || Math.max(y0, y1) + r < b[1];
          for (const it of quads.length ? roads : []) {
            const g = it.g;
            const pts = it.r.pts;
            const own = it.r === wt.road;
            for (let j = 0; j + 3 < g.length; j += 2) {
              if (own && Math.min(pts[j], pts[j + 2]) < d0 + zone && Math.max(pts[j], pts[j + 2]) > d0 - zone) continue;
              if (apart(box, g[j], g[j + 1], g[j + 2], g[j + 3], it.hw)) continue;
              for (const { k, Q, qb } of quads) {
                if (apart(qb, g[j], g[j + 1], g[j + 2], g[j + 3], it.hw)) continue;
                if (quadDist(g[j], g[j + 1], g[j + 2], g[j + 3], Q) < it.hw) {
                  fail3('Fahrbahn im Wasser', `${wt.name}: eine Fahrbahn (${it.r.kind}) läuft ${Math.round(Math.abs(D.X[k]))} m neben der Brücke durch das Wasser`);
                  j = g.length;
                  break;
                }
              }
            }
          }
        }
        // das Wasser der Orte (quer unter der Ortsdurchfahrt): dieselbe Blende
        for (const t of sc.towns) {
          if (!t.river || !t.river.drawn || !t.river.drawn.X) continue;
          fl.town++;
          checkFade(t.river, t.river.drawn);
        }
        // die Namen: auf der Achse ihres Wassers, mit Luft zu jeder Fahrbahn, frei von Marken und Zeichen, ganz im Bild,
        // nur wo das Wasser deckend ist (RIVER_FADE: beide Enden der Schrift)
        const cam = navi.cam;
        const segs = [];
        for (const it of roads) {
          const g = it.g;
          let px = NaN;
          let py = NaN;
          let pr = 0;
          for (let j = 0; j + 1 < g.length; j += 2) {
            cam.project(g[j], g[j + 1], o);
            const r = (it.hw + 1.8) * o[2];
            if (o[2] > 0 && Number.isFinite(px)) segs.push(px, py, o[0], o[1], Math.max(pr, r));
            px = o[2] > 0 ? o[0] : NaN;
            py = o[1];
            pr = r;
          }
        }
        const labels = navi.riverLabels || [];
        for (const [li, lb] of labels.entries()) {
          fl.labels++;
          fl.names.add(lb.name);
          const D = lb.drawn;
          const AX = [];
          const AY = [];
          for (let k = 0; k < D.X.length; k++) {
            cam.project(D.near[k * 2], D.near[k * 2 + 1], o);
            const nx = o[0];
            const ny = o[1];
            cam.project(D.far[k * 2], D.far[k * 2 + 1], o);
            AX.push((nx + o[0]) / 2);
            AY.push((ny + o[1]) / 2);
          }
          // nächster Punkt der Achse im Bild: Abstand und Deckkraft dort
          const onAx = (px, py) => {
            let best = Infinity;
            let al = NaN;
            for (let k = 1; k < AX.length; k++) {
              const vx = AX[k] - AX[k - 1];
              const vy = AY[k] - AY[k - 1];
              const l2 = vx * vx + vy * vy;
              const t = l2 > 1e-12 ? Math.min(Math.max(((px - AX[k - 1]) * vx + (py - AY[k - 1]) * vy) / l2, 0), 1) : 0;
              const dd = Math.hypot(px - AX[k - 1] - vx * t, py - AY[k - 1] - vy * t);
              if (dd < best) {
                best = dd;
                al = D.al ? D.al[k - 1] + (D.al[k] - D.al[k - 1]) * t : 1;
              }
            }
            return [best, al];
          };
          const onAxis = onAx(lb.x, lb.y)[0];
          if (onAxis > 1.5) fail3('Name neben dem Wasser', `Name ${lb.name} ${onAxis.toFixed(1)} Bildpunkte neben seinem Wasser`);
          if (lb.wide) fl.inWater++;
          const ux = Math.cos(lb.a);
          const uy = Math.sin(lb.a);
          const alMin = Math.min(onAx(lb.x - ux * lb.half, lb.y - uy * lb.half)[1], onAx(lb.x + ux * lb.half, lb.y + uy * lb.half)[1]);
          if (!(alMin >= 0.99)) fail3('Name in der Blende', `Name ${lb.name} reicht dorthin, wo sein Wasser nur noch ${alMin.toFixed(2)} deckend ist`);
          for (let j = 0; j < segs.length; j += 5) {
            const dd = segDist(lb.x - ux * lb.half, lb.y - uy * lb.half, lb.x + ux * lb.half, lb.y + uy * lb.half, segs[j], segs[j + 1], segs[j + 2], segs[j + 3]);
            if (dd < lb.hh + segs[j + 4] + RIVER_LABEL.road - 0.5) {
              fail3('Name an einer Fahrbahn', `Name ${lb.name} liegt an einer Fahrbahn (${dd.toFixed(1)} Bildpunkte)`);
              break;
            }
          }
          const b = lb.box;
          if (b[0] < 1 || b[2] > W - 1 || b[1] < navi.top || b[3] > H - 56) fail3('Name am Rand', `Name ${lb.name} ragt unter Ansage oder Karte oder aus dem Bild`);
          for (const r of navi.taken || []) if (r !== b && overlap(r, b)) fail3('Name auf einer Marke', `Name ${lb.name} liegt auf einer Marke (${r.type})`);
          for (const c of navi.pois || []) if (Math.hypot(Math.max(b[0] - c.x, 0, c.x - b[2]), Math.max(b[1] - c.y, 0, c.y - b[3])) < c.r - 0.5) fail3('Name unter einem Zeichen', `Name ${lb.name} liegt unter einem Zeichen (${c.type})`);
          for (const c of labels.slice(li + 1)) if (overlap(c.box, b)) fail3('Namen übereinander', `Namen ${lb.name} und ${c.name} übereinander`);
        }
      }
      if (trip.target >= 0) fail3('Ziel', 'Ziel nicht erreicht');
    }
    setRoadAhead(null);
    ok(!bad3.size, 'Flüsse im Navi: ' + [...bad3].map(([k, l]) => `${k} (${l.n}×): ${l.join(' | ')}`).join(' || '));
    const names = [...fl.names];
    ok(fl.frames > 500 && fl.rigid > 500 && fl.bent > 200 && fl.ended > 20 && fl.faded > 5000 && fl.town > 200 && fl.arms > 200 && fl.labels > 200 && fl.inWater > 10 && ['Nidda', 'Regnitz', 'Main'].every((nm) => names.includes(nm)), 'Flüsse im Navi: zu wenig geprüft ' + JSON.stringify({ ...fl, names }));
    console.log('  Flüsse im Navi: ' + JSON.stringify({ ...fl, names: names.length }));
  }

  // Baustellen im Navi (Besitzer, 16.12.2026: „Bitte zeichne auch die Baustellen im Navi ein“): Fahrten mit Baustellen,
  // wo das Spiel sie einrichtet (game/baustelle.js: BAUSTELLE.ahead vor dem Wagen, Autobahn ohne Gabelung davor und
  // darin), angeschlossen wie in src/main.js (setWorks). Die Nahansicht kennt sie: ihre Streifen reichen vom Rand der
  // Fahrbahn bis an die Gasse der Welt (world/baustelle-plan.js) und rechts bis zum Standstreifen, die Route führt durch
  // die Gasse, das Warnzeichen steht am Beginn der Verengung und ist im Bild, solange er gut vor dem Auto liegt, und die
  // gesperrten Spuren sind rot-weiß gezeichnet.
  {
    const { setWorks } = await import('../src/map/roadahead.js');
    const { BAU, BAU_LEN, bauGasse } = await import('../src/world/baustelle-plan.js');
    const { forkBetween, BAUSTELLE } = await import('../src/game/baustelle.js');
    const { BAU_ROT } = await import('../src/map/symbols.js');
    let zone = null;
    setWorks(() => zone);
    const bz = { zones: 0, frames: 0, samples: 0, route: 0, sign: 0, red: 0 };
    const bad4 = new Map();
    const GB = { left: 0, right: 0 };
    const rec = { red: 0 };
    const ctxRed = (canvas) =>
      new Proxy({ canvas }, {
        get: (t, k) => (k in t ? t[k] : k === 'fill' ? () => t.fillStyle === BAU_ROT && rec.red++ : k === 'measureText' ? (s) => ({ width: String(s).length * 9 }) : k === 'createLinearGradient' ? () => ({ addColorStop: nop }) : nop),
        set: (t, k, v) => ((t[k] = v), true),
      });
    for (const [from, to] of [['Erlensee', 'Wetzlar'], ['Nürnberg', 'Würzburg']]) {
      const sp = findPlace(from);
      let s0 = 11;
      const trip = new Trip({ start: places[sp].node, place: sp, rng: () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647) });
      const nav = new NavModel(trip);
      trip.setTarget(findPlace(to));
      const navi = new NaviScreen();
      navi.budget = 0;
      const st = { dark: false, nav: { model: nav, bidder: '', bid: '', clockMin: 600, visible: true, visited: {} } };
      let x = J.L0;
      let next = 2000;
      zone = null;
      const fail4 = (kind, msg) => {
        const l = bad4.get(kind) || Object.assign([], { n: 0 });
        l.n++;
        if (l.length < 2) l.push(`${from} → ${to}, ${Math.round(trip.s)} m: ${msg}`);
        bad4.set(kind, l);
      };
      for (let i = 0; i < 80000 && trip.target >= 0; i++) {
        const sec = trip.section;
        // wie das Spiel: einrichten, wo Platz ist, abbauen, wenn sie hinter dem Wagen liegt oder er die Autobahn verlässt
        if (zone && (sec.kind !== 'ab' || trip.s > zone.s0 + BAU_LEN + BAUSTELLE.tidy)) {
          zone = null;
          next = trip.s + 3000;
        }
        if (!zone && sec.kind === 'ab' && trip.s > next) {
          const a = trip.s + BAUSTELLE.ahead;
          if (!forkBetween(trip, a - BAUSTELLE.room, a + BAU_LEN + 60, trip.s)) {
            zone = { s0: a };
            bz.zones++;
          } else next = trip.s + 400;
        }
        const sp2 = zone ? 30 : 300;
        const s = trip.s + sp2 / 15;
        if (sec.kind === 'ab') {
          const f = sec.fork;
          if (f && !f.taken && f.s - s < J.decel - 20) x = trip.planFor(f) === 'exit' ? J.L0 : 5.625;
          else if (s - sec.s0 > J.accel) x = zone && s > zone.s0 - 50 && bauGasse(s - zone.s0, GB) ? (GB.left + GB.right) / 2 : 5.625;
        } else x = J.L0;
        const p0 = trip.profile(s);
        x = Math.min(Math.max(x, p0.xmin), p0.xmax);
        trip.update(s, x);
        nav.update(1 / 15);
        if (!zone) continue;
        rec.red = 0;
        navi.draw(ctxRed({ width: 1024, height: 640 }), 0, 0, W, H, st, 1 / 15);
        if (navi.closeW < 1 || !navi.lastClose) continue;
        bz.frames++;
        const { sc, q } = navi.lastClose;
        const ahead = zone.s0 - trip.s;
        // (so weit reicht der Boden der Nahansicht bis in den Dunst)
        const far = navi.gz1 / q;
        const wk = sc.works[0];
        if (sc.works.length !== 1 || !wk) {
          if (ahead < far && ahead + BAU_LEN > -50) fail4('nicht in der Szene', `Baustelle ${Math.round(ahead)} m voraus nicht in der Nahansicht`);
          continue;
        }
        // die Streifen: Kante der Fahrbahn, Gasse und rechter Rand wie in der Welt (Breiten quer zur Straße, Meter)
        for (let k = 0; k < wk.u.length; k++) {
          bz.samples++;
          bauGasse(wk.u[k], GB);
          const X = (A) => A[k * 2 + 1];
          const dErr = Math.abs(wk.gl[k * 2] - (zone.s0 + wk.u[k] - trip.s));
          const err = Math.max(Math.abs(X(wk.gl) - X(wk.left) - (GB.left - BAU.edge)), Math.abs(X(wk.gr) - X(wk.gl) - (GB.right - GB.left)), Math.abs(X(wk.right) - X(wk.gr) - (BAU.roadRight - GB.right)));
          if (err > 0.1 || dErr > 0.01) {
            fail4('Streifen', `Streifen bei u = ${wk.u[k]} m nicht an der Gasse der Welt (${err.toFixed(2)} m quer, ${dErr.toFixed(2)} m längs)`);
            break;
          }
        }
        // die Route durch die Gasse
        const lin = (A, u) => {
          let k = 1;
          while (k < wk.u.length - 1 && wk.u[k] < u) k++;
          const t = Math.min(Math.max((u - wk.u[k - 1]) / (wk.u[k] - wk.u[k - 1]), 0), 1);
          return A[(k - 1) * 2 + 1] + (A[k * 2 + 1] - A[(k - 1) * 2 + 1]) * t;
        };
        for (let k = 0; k + 1 < sc.route.length; k += 2) {
          const u = sc.route[k] + trip.s - zone.s0;
          if (u < wk.u[0] || u > wk.u[wk.u.length - 1]) continue;
          bz.route++;
          const Xr = sc.route[k + 1];
          if (Xr < lin(wk.gl, u) + 1 || Xr > lin(wk.gr, u) - 1) {
            fail4('Route', `Route bei u = ${Math.round(u)} m nicht in der Gasse (${Xr.toFixed(2)} statt ${lin(wk.gl, u).toFixed(2)} … ${lin(wk.gr, u).toFixed(2)})`);
            break;
          }
        }
        // das Warnzeichen: als Marke am Beginn der Verengung, gezeichnet, solange es gut vor dem Auto liegt
        const mk = sc.marks.find((m) => m.type === 'bau');
        if (ahead > 0 && ahead < far && (!mk || Math.abs(mk.d - ahead) > 0.01)) fail4('Warnzeichen in der Szene', `Warnzeichen ${Math.round(ahead)} m voraus fehlt in der Szene`);
        if (ahead > 120 && ahead < 600) {
          if ((navi.taken || []).some((r) => r.type === 'bau')) bz.sign++;
          else fail4('Warnzeichen im Bild', `Warnzeichen ${Math.round(ahead)} m voraus nicht gezeichnet`);
        }
        // rot-weiß im Bild, sobald die Verengung nah ist und solange der Wagen in ihr fährt
        if (ahead < 500 && ahead > -BAU_LEN + 50) {
          if (rec.red > 0) bz.red++;
          else fail4('rot-weiß', `keine roten Felder ${Math.round(ahead)} m vor dem Beginn der Baustelle`);
        }
      }
      if (trip.target >= 0) fail4('Ziel', 'Ziel nicht erreicht');
    }
    setWorks(null);
    ok(!bad4.size, 'Baustellen im Navi: ' + [...bad4].map(([k, l]) => `${k} (${l.n}×): ${l.join(' | ')}`).join(' || '));
    ok(bz.zones >= 3 && bz.frames > 500 && bz.samples > 20000 && bz.route > 5000 && bz.sign > 50 && bz.red > 100, 'Baustellen im Navi: zu wenig geprüft ' + JSON.stringify(bz));
    console.log('  Baustellen im Navi: ' + JSON.stringify(bz));
  }

  // Adapter auf course.preview (Paket K2), so umgeleitet wie in src/main.js: Format und Länge der Linie, das Navi
  // zeichnet ohne Fehler, und die Übergabe zwischen Karte und Nahansicht stimmt am Auto (die gedrehte Karte führt ihre
  // Straße dort nach vorn, wie die Linie der Welt) – eine Fahrt mit course.fill vor jedem Bild (wie die Welt), eine
  // ohne (preview rechnet dann aus den Profilen)
  if (existsSync(new URL('../src/game/course.js', import.meta.url))) {
    const { Course, MapPlanner } = await import('../src/game/course.js');
    const G = await import('../src/map/graph.js');
    const shapes = await import('../src/map/shapes.js');
    const { sectionWater } = await import('../src/map/crossings.js');
    const { roadAhead, setRoadAhead, closeScene, curvePoint, STEP } = await import('../src/map/roadahead.js');
    const course = new Course({ planner: new MapPlanner({ graph: G, shapes, water: sectionWater }) });
    setRoadAhead((trip, s, dMax) => course.preview(trip, s, dMax));
    cur = null;
    const k2 = { frames: 0, lines: 0, bad: 0, nan: 0, dpsi: [] };
    const P = [0, 0];
    for (const [target, seed, fill] of [['Hamburg', 5, true], ['München', 6, false]]) {
      let s0 = seed;
      const trip = new Trip({ rng: () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647) });
      const nav = new NavModel(trip);
      trip.setTarget(findPlace(target));
      const navi = new NaviScreen();
      const st = { dark: false, nav: { model: nav, bidder: '', bid: '', clockMin: 600, visible: true, visited: {} } };
      let x = J.L0;
      for (let i = 0; i < 2400; i++) {
        const sec = trip.section;
        const s = trip.s + (sec.kind === 'stadt' ? 13 : sec.kind === 'ab' ? 36 : sec.kind === 'land' ? 24 : 20) / 15;
        if (sec.kind === 'ab') {
          const f = sec.fork;
          if (f && !f.taken && f.s - s < J.decel - 20) x = trip.planFor(f) === 'exit' ? J.L0 : 5.625;
          else if (s - sec.s0 > J.accel) x = 5.625;
        } else x = J.L0;
        const p0 = trip.profile(s);
        trip.update(s, Math.min(Math.max(x, p0.xmin), p0.xmax));
        nav.update(1 / 15);
        if (fill) course.fill(trip, trip.s, null, 1 / 15);
        navi.draw(ctxOf({ width: 1024, height: 640 }), 0, 0, W, H, st, 1 / 15);
        k2.frames++;
        if (i % 20) continue;
        const L = roadAhead(trip, trip.s, 3000);
        k2.lines++;
        if (L.n !== 3000 / STEP + 1 || Math.abs(L.x[0]) + Math.abs(L.z[0]) > 0.01 || Math.abs(L.z[1] - STEP) > 1 || !Number.isFinite(L.psi)) k2.bad++;
        for (const r of closeScene(trip, 2200, 500, nav.instruction()).roads) {
          for (let j = 0; j + 1 < r.pts.length; j += 2) if (!curvePoint(L, r.pts[j], r.pts[j + 1], P).every(Number.isFinite)) k2.nan++;
        }
        if (trip.section.kind === 'ab' && !nav.hop) {
          // Richtung der Straße am Auto: auf der Karte (über die Sehne des Navis, gedreht wie gezeichnet) und in der
          // Nahansicht (Linie der Welt); 0 = nach vorn
          const d = nav.cur.dirAt(nav.pose.a, Math.max(nav.chordKm, 0.15) / kmPerUnit(nav.pose.y), [0, 0]);
          const a = Math.atan2(d[1], d[0]) + navi.view.rot + Math.PI / 2 - Math.atan2(L.x[1] - L.x[0], L.z[1] - L.z[0]);
          k2.dpsi.push(Math.abs(Math.atan2(Math.sin(a), Math.cos(a))));
        }
      }
    }
    setRoadAhead(null);
    k2.dpsi.sort((a, b) => a - b);
    const med = k2.dpsi.length ? (k2.dpsi[k2.dpsi.length >> 1] * 180) / Math.PI : NaN;
    ok(k2.lines > 200 && k2.bad === 0 && k2.nan === 0, 'K2-Adapter: Linie von course.preview passt nicht ' + JSON.stringify({ ...k2, dpsi: k2.dpsi.length }));
    ok(k2.dpsi.length > 50 && med < 2, 'K2-Adapter: Karte und Nahansicht zeigen am Auto in verschiedene Richtungen (Median ' + med + '°)');
    console.log('  K2-Adapter (course.preview): ' + JSON.stringify({ frames: k2.frames, lines: k2.lines, headings: k2.dpsi.length, medianDeg: +med.toFixed(2) }));
  } else console.log('  K2-Adapter: übersprungen (src/game/course.js kommt mit ausbau)');
  // --- Ein Name je Ort (COMMON.md §9.4): Navi und Schilder zeigen denselben, unverwechselbaren Namen ---------------
  // Der Name eines Orts ist überall der der Karte (places[].name) mit allem, was Orte auseinanderhält: „Frankfurt
  // (Oder)“ ist nicht „Frankfurt“ (das wäre in diesem Spiel Frankfurt am Main). Kürzen darf nur die Schrift: kleiner
  // setzen, zuletzt Auslassungspunkte am Ende, und davor bleibt stehen, was den Ort von jedem anderen unterscheidet.
  // Für alle Orte der Karte: Ortstafel, Ortsende und Zielschild des Schilderplans nennen den Namen, die Tafel bricht
  // ihn höchstens um; das Navi zeigt ihn im Kärtchen und in der Ansage der Ankunft ungekürzt (neben der breitesten
  // Angabe rechts bzw. der längsten Entfernung; fast immer mit dem Brunnen davor, „Marktbrunnen, Würzburg“), in der Nebenzeile „dann zum Ziel …“ neben fünf Spurpfeilen und im
  // Routenstreifen höchstens hinter dem Stück gekürzt, das ihn eindeutig macht; die große Karte führt denselben Namen.
  // Die Ansage im HUD (Drohnenansicht, schmale Formate) bricht lange Zeilen um und kürzt nie (docs/style.css).
  // Kein Modul der Welt ruft die Kurznamen der Ortsschilder des Stadtbaukastens (signName), die Zusätze streichen.
  // Schriftbreiten schätzt eine Tabelle nach oben ab (je Zeichen das breitere aus Arial fett und Inter fett, der
  // Ersatzschrift ohne Helvetica und Arial, dazu 2 %; im Browser misst die Leinwand). Der Ort aus dem Stadtbaukasten
  // heißt ebenso (tools/citykit-test.mjs).
  {
    const { splitName } = await import('../src/world/xxl/signs.js');
    const { sectionSigns } = await import('../src/world/xxl/signplan.js');
    const { fit } = await import('../src/map/symbols.js');
    const names = places.map((p) => p.name);
    ok(new Set(names).size === names.length, 'Ortsnamen: zwei Orte heißen gleich');
    const lcp = (a, b) => {
      let i = 0;
      while (i < a.length && i < b.length && a[i] === b[i]) i++;
      return i;
    };
    // so viele Zeichen vom Anfang machen den Namen eindeutig (mehr als er hat: er darf nie gekürzt werden)
    const keepLen = names.map((a, i) => 1 + Math.max(...names.map((b, j) => (i === j ? 0 : lcp(a, b)))));
    const EM = new Map();
    const put = (chars, w) => {
      for (const c of chars) EM.set(c, w);
    };
    put(' ', 0.28);
    put("ilIî.,:;'!|·", 0.34);
    put('jtfr()', 0.41);
    put('-/', 0.47);
    put('abcdeghknopqsuvxyzàãäèéöüß', 0.66);
    put('w', 0.85);
    put('m', 0.92);
    put('ABCDEFHJKLNPRSTUVXYZÄÈÜ', 0.77);
    put('GOQÖ', 0.78);
    put('M', 0.94);
    put('W', 1.04);
    put('0123456789', 0.68);
    put('–', 0.56);
    put('…', 1.01);
    const emOf = (text) => {
      let w = 0;
      for (const c of text) w += EM.get(c) ?? (c.codePointAt(0) > 0x2000 ? 1.4 : 0.74);
      return w;
    };
    const texts = [];
    const ctx = new Proxy({ font: '10px x' }, {
      get: (t, k) => (k in t ? t[k] : k === 'measureText' ? (s) => ({ width: emOf(String(s)) * parseFloat(/([\d.]+)px/.exec(t.font)[1]) * 1.02 }) : k === 'fillText' ? (s) => void texts.push(String(s)) : k === 'createLinearGradient' ? () => ({ addColorStop: nop }) : nop),
      set: (t, k, v) => ((t[k] = v), true),
    });
    // ganz gezeigt, oder am Ende gekürzt hinter einem Anfang, der den Namen eindeutig macht
    const shown = (text, i) => {
      const name = names[i];
      if (text.includes(name)) return true;
      if (!text.endsWith('…')) return false;
      for (let n = name.length - 1; n >= keepLen[i]; n--) if (text.endsWith(name.slice(0, n) + '…')) return true;
      return false;
    };
    const trip = new Trip({});
    const nav = new NavModel(trip);
    const navi = new NaviScreen();
    const st = { bidder: '', bid: '', clockMin: 23 * 60 };
    const e = { places: 0, card: 0, cardGoal: 0, bannerGoal: 0, split: 0, subCut: 0, stripCut: 0, noRoute: 0, wende: 0, kreuze: 0, knopf: 0 };
    const wrong = [];
    for (const p of places) {
      const i = p.i;
      const name = p.name;
      e.places++;
      // Welt: Ortstafel, Ortsende, Zielschild
      const sec = { kind: 'stadt', place: i, s0: 1000, s1: 1500, spotS: 1300, node: 0, frame: 1 };
      const sg = sectionSigns(null, [sec], sec, [], { tables: false, target: i });
      if (!['ort', 'ortsende', 'ziel'].every((kind) => sg.some((q) => q.kind === kind && q.texts.length === 1 && q.texts[0] === name))) wrong.push(`${name}: Schilderplan nennt ihn anders`);
      const lines = splitName(name);
      if (lines.length > 1) e.split++;
      // umbrochen an einem Leerzeichen (es entfällt) oder hinter einem Bindestrich (er bleibt): sonst fehlt kein Zeichen
      if (lines.length > 2 || (lines.join(' ') !== name && lines.join('') !== name) || lines.some((ln) => !ln || ln !== ln.trim())) wrong.push(`${name}: Ortstafel zeigt „${lines.join(' / ')}“`);
      if (PLACE_BY_INDEX[i].name !== name) wrong.push(`${name}: große Karte nennt ihn „${PLACE_BY_INDEX[i].name}“`);
      // Navi: Ansage der Ankunft mit der längsten Entfernung davor (das Ziel ist der Brunnen des Orts: „Marktbrunnen,
      // Würzburg“, wo es passt, sonst der Ort allein)
      texts.length = 0;
      navi.drawBanner(ctx, { turn: 'arrive', dist: 1900, head: goalName(p), short: name, sub: 'Neben dem Brunnen anhalten', lanes: null }, W, 'light', null);
      if (texts.includes(goalName(p))) e.bannerGoal++;
      else if (!texts.includes(name)) wrong.push(`${name}: Ansage der Ankunft zeigt „${texts.find((q) => q.includes(name.slice(0, 3)))}“`);
      // die Zeile der Ansage vor einer Ausfahrt mit dem Namen des Orts und einer zweistelligen Nummer, in einem Satz
      texts.length = 0;
      navi.drawBanner(ctx, { turn: 'exit', dist: 950, say: '950 m', head: 'Ausfahrt ' + name, no: 37, sub: '', lanes: { n: 5, use: [4], exit: true } }, W, 'light', null);
      const sub = texts.find((q) => q.includes(name.slice(0, keepLen[i])));
      if (!texts.includes('In 950 m') || !texts.includes('37') || !sub || !shown(sub, i)) wrong.push(`${name}: Zeile der Ausfahrt zeigt „${texts.join(' ')}“`);
      else if (!sub.includes(name)) e.subCut++;
      // … und führt der Weg hinter der Ausfahrt zurück, sagt die Zeile in jeder Fassung „wenden“ (Prüfung des Navis,
      // 16.12.2026: vor Hanau stand bis 350 m davor nur „In 900 m bei 7 Hanau rechts“ – das Wenden fiel als Erstes weg)
      for (const say of ['950 m', '6,7 km']) {
        texts.length = 0;
        navi.drawBanner(ctx, { turn: 'exit', dist: 950, say, head: 'Ausfahrt ' + name, no: 37, sub: '', wende: true, lanes: { n: 5, use: [4], exit: true } }, W, 'light', null);
        const nm = texts.find((q) => q.includes(name.slice(0, keepLen[i])));
        if (!texts.includes('In ' + say) || !texts.includes('37') || !nm || !shown(nm, i) || !texts.some((q) => /\bwenden$/.test(q))) wrong.push(`${name}: Zeile der Ausfahrt mit Wenden zeigt „${texts.join(' ')}“`);
        else e.wende++;
      }
      // der Knopf der Ausfahrt mit ihrem Schild: am rechten Rand steht das Schild links vom Knopf, sonst rechts – nie
      // über den Rand hinaus (Prüfung des Navis, 16.12.2026: dort stand nur „Hamburg-Ved“)
      for (const [x, k] of [[W - 30, 1], [W - 90, 0.8], [180, 1]]) {
        texts.length = 0;
        const b = exitButton(ctx, x, 200, { routeCase: '#1d4fb8' }, k, name, false, W);
        if (b[0] < 0 || b[2] > W || !texts.some((q) => shown(q, i)) || (x < W / 2 && b[0] < x - 20 * k)) wrong.push(`${name}: Schild der Ausfahrt bei x ${x} reicht von ${Math.round(b[0])} bis ${Math.round(b[2])} (Breite ${W})`);
        else e.knopf++;
      }
      // Routenstreifen (Orte unterwegs, höchstens 150 Bildpunkte)
      ctx.font = '600 16px x';
      const stop = fit(ctx, name, 150);
      if (!shown(stop, i)) wrong.push(`${name}: Routenstreifen zeigt „${stop}“`);
      else if (stop !== name) e.stripCut++;
      // Kärtchen unten: der ganze Name neben der breitesten Angabe rechts (meist mit dem Brunnen davor; nur wo der
      // nicht mehr daneben passt, steht der Ort allein da)
      trip.setTarget(i);
      nav.update(0.1);
      if (!nav.route || trip.target !== i) {
        e.noRoute++;
        continue;
      }
      texts.length = 0;
      navi.drawBottom(ctx, nav, { ...nav.instruction(), turn: 'straight', mapKm: 8888, toTarget: '8.888 km', mins: 59 }, st, W, H, 'light');
      const card = texts.find((q) => q.startsWith('⛲ '));
      if (card !== '⛲ ' + goalName(p) && card !== '⛲ ' + name) wrong.push(`${name}: Kärtchen zeigt „${card}“ neben „${texts.find((q) => q.includes('Ankunft'))}“`);
      else {
        e.card++;
        if (card !== '⛲ ' + name) e.cardGoal++;
      }
    }
    // dasselbe an jedem Kreuz und Dreieck der Karte: „am 7 Frankfurter Kreuz … wenden“
    for (const nd of nodes) {
      if (!nd.edges || nd.edges.length < 3) continue;
      const head = nodeTitle(nd);
      if (head.startsWith('Ausfahrt ')) continue;
      e.kreuze++;
      texts.length = 0;
      navi.drawBanner(ctx, { turn: 'exit', dist: 950, say: '6,7 km', head, no: 37, sub: '', wende: true, road: 'A3', towards: 'Frankfurt am Main', lanes: null }, W, 'light', null);
      if (!texts.includes('In 6,7 km') || !texts.some((q) => /\bwenden$/.test(q))) wrong.push(`${head}: Zeile mit Wenden zeigt „${texts.join(' ')}“`);
      else e.wende++;
    }
    ok(!wrong.length, 'Ein Name je Ort: ' + wrong.slice(0, 12).join(' | '));
    ok(e.places === 427 && e.card >= 420 && e.noRoute <= 3 && e.split > 20 && e.cardGoal >= 330 && e.bannerGoal >= 400 && e.kreuze > 20 && e.wende === 2 * e.places + e.kreuze && e.knopf === 3 * e.places, 'Ein Name je Ort: zu wenig geprüft ' + JSON.stringify(e));
    // die Kurznamen des Stadtbaukastens streichen Zusätze („Frankfurt (Oder)“ → „Frankfurt“): Navi, Karte, Schilder
    // und Orte der Welt rufen sie nicht
    const src = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
    const callers = ['map/navroute.js', 'map/navview.js', 'map/mapview.js', 'map/roadahead.js', 'map/symbols.js', 'ui/mapscreen.js', 'world/xxl/signplan.js', 'world/xxl/signs.js', 'world/xxl/towns.js', 'world/xxl/world.js']
      .filter((f) => /\bsignName\(/.test(src(f)));
    ok(!callers.length, 'Ein Name je Ort: Kurznamen des Stadtbaukastens in ' + callers.join(', '));
    // die Ansage im HUD steht auf dem Handy in einer Spalte von rund 240 Bildpunkten: dort passt kaum ein Name in eine
    // Zeile. Weder ihre Regel noch die ihres Texts hält ihn deshalb in einer Zeile oder setzt Auslassungspunkte (wo er
    // umbricht, misst die Klick-Probe im Browser: naviAmHandy)
    const css = readFileSync(new URL('../docs/style.css', import.meta.url), 'utf8');
    const rule = (sel) => (css.match(new RegExp('^' + sel.replace(/\./g, '\\.') + ' \\{([^}]*)\\}', 'm')) || [])[1] || '';
    ok(/overflow-wrap: break-word/.test(rule('.navi-turn-text')) && !/nowrap|text-overflow|line-clamp/.test(rule('.navi-turn') + rule('.navi-turn-text')), 'Ein Name je Ort: die Ansage im HUD kürzt den Namen (.navi-turn in docs/style.css)');
    console.log('  Ein Name je Ort: ' + JSON.stringify(e));
  }
  // Die Zeile unten gehört der Fahrt (Audit 8, Befund K4, 16.12.2026): Der NaviScreen lebt so lange wie das Cockpit,
  // jede Fahrt bringt ein neues NavModel (main/fahrt.js xxlStart). Was er sich für die Zeile merkt (die Kilometer zum
  // Ziel, als es kam, für den Fortschrittsstreifen; die gezeigte Minute der Ankunft), beginnt mit jeder Fahrt neu: Ein
  // NaviScreen, der schon eine Fahrt gezeigt hat, zeichnet die Zeile der nächsten Fahrt Strich für Strich und Wort für
  // Wort wie ein neuer. Vorher hing der Streifen nur an der Nummer des Ziels: Eine neue Fahrt zum Ort des letzten Ziels,
  // näher als damals, begann teilgefüllt (60 % statt 0), und die Minute der Ankunft stand eine Minute zu früh.
  {
    const zeile = (navi, nav, mapKm, clock) => {
      const out = [];
      const c = new Proxy({ font: '10px x' }, {
        get: (t, k) => (k in t ? t[k] : k === 'measureText' ? (q) => ({ width: String(q).length * 9 }) : k === 'fillText' || k === 'lineTo' ? (...a) => void out.push(k + ' ' + a.map((v) => (typeof v === 'number' ? v.toFixed(2) : v)).join(' ')) : k === 'createLinearGradient' ? () => ({ addColorStop: nop }) : nop),
        set: (t, k, v) => ((t[k] = v), true),
      });
      navi.drawBottom(c, nav, { ...nav.instruction(), mapKm, toTarget: mapKm + ' km', clock }, { bidder: '', bid: '', clockMin: 600 }, W, H, 'light');
      return out;
    };
    const ziel = findPlace('Hamburg');
    const fahrt = () => {
      const trip = new Trip({});
      const nav = new NavModel(trip);
      trip.setTarget(ziel);
      nav.update(0.1);
      return nav;
    };
    const a = fahrt();
    const b = fahrt();
    const alt = new NaviScreen();
    // die erste Fahrt: das Ziel kommt bei 300 km, Ankunft 10:01; nach 50 km ist der Streifen ein Sechstel voll
    const z0 = zeile(alt, a, 300, 60);
    const z1 = zeile(alt, a, 250, 60);
    ok(a.route && b.route && z1.filter((q) => q.startsWith('lineTo')).length === z0.filter((q) => q.startsWith('lineTo')).length + 1, `Zeile des Navis: der Streifen füllt sich nicht (${z0.join(' | ')} → ${z1.join(' | ')})`);
    // die nächste Fahrt (neues NavModel, derselbe NaviScreen) zum selben Ort, 120 km entfernt, Ankunft 10:02,1
    const neu = zeile(new NaviScreen(), b, 120, 126).join(' | ');
    const benutzt = zeile(alt, b, 120, 126).join(' | ');
    ok(benutzt === neu, `Zeile des Navis: die nächste Fahrt beginnt mit dem Stand der vorigen (${benutzt}) statt wie neu (${neu})`);
    // und danach weiter wie auf einem neuen (bei 60 km halb voll)
    const frisch = new NaviScreen();
    zeile(frisch, b, 120, 126);
    ok(zeile(alt, b, 60, 126).join(' | ') === zeile(frisch, b, 60, 126).join(' | '), 'Zeile des Navis: die nächste Fahrt füllt den Streifen anders als auf einem neuen NaviScreen');
  }
  // Ebenso der Überblick nach einem neuen Ziel und alles, was die Karte im Bild sonst je Fahrt mitführt (Maßstab,
  // Drehung, Lage des Autos): Ein NaviScreen, der schon eine Fahrt gezeigt hat, zeigt die nächste Bild für Bild wie ein
  // neuer – auch nach „Neustart“ kurz nach einem Überblick oder mitten in einem. (Code-Audit 11 R25-S1, 19.12.2026: Der
  // Überblick hing an ovEndT des vorigen Streams; endete er weniger als OVERVIEW.pause Sekunden vor dem Neustart, bekam
  // das erste Ziel des neuen Streams keinen – im Browser kam der erste Überblick erst 14 s später, mit dem nächsten Ziel.)
  {
    const lauf = (navi, zielBei, bis) => {
      const trip = new Trip({});
      const nav = new NavModel(trip);
      const st = { dark: false, nav: { model: nav, bidder: '', bid: '', clockMin: 600, visible: true, visited: {} } };
      const spur = [];
      for (let i = 0; i < 4000; i++) {
        if (i === zielBei) trip.setTarget(findPlace('Kassel'));
        const sec = trip.section;
        const s = trip.s + (sec.kind === 'ab' ? 36 : 15) / 15;
        const x = sec.kind === 'ab' ? 5.625 : J.L0;
        const p0 = trip.profile(s);
        trip.update(s, Math.min(Math.max(x, p0.xmin), p0.xmax));
        nav.update(1 / 15);
        navi.draw(ctxOf({ width: 1024, height: 640 }), 0, 0, W, H, st, 1 / 15);
        spur.push([navi.ov, navi.logK.toFixed(3), navi.carY.toFixed(3), navi.phiOff.toFixed(3), navi.closeW.toFixed(3)].join(' '));
        if (bis(navi, i)) break;
      }
      return spur;
    };
    const frisch = lauf(new NaviScreen(), 20, (n, i) => i >= 260);
    ok(frisch.some((z) => z.startsWith('out ')) && frisch.some((z) => z.startsWith('back ')), 'Überblick der nächsten Fahrt: Prüfstand – auf einem neuen NaviScreen kein Überblick');
    for (const [wann, bis] of [['kurz nach dem Überblick', (n, i, alt) => alt && n.ov === null], ['mitten im Überblick', (n) => n.ov === 'out' && n.t - n.ovStart > 2]]) {
      const alt = new NaviScreen();
      let war = false;
      lauf(alt, 5, (n, i) => {
        war = war || n.ov === 'back';
        return bis(n, i, war);
      });
      const zweite = lauf(alt, 20, (n, i) => i >= 260);
      const k = zweite.findIndex((z, i) => z !== frisch[i]);
      ok(k < 0, `Überblick der nächsten Fahrt (${wann}): Bild ${k} anders als auf einem neuen NaviScreen (ov logK carY phiOff closeW): ${zweite[k]} statt ${frisch[k]}`);
    }
  }
  // Name des Ziels im Überblick: Steht die Fahne ganz im Bild, steht der Name ihres Orts daneben – nur wo dort schon der
  // Knopf einer Ausfahrt steht, nicht. (Code-Audit 11 R59-D3, 22.12.2026: Die Punkte der Nachbarorte nahmen ihm den
  // Platz. Aus der Gegend von Frankfurt fehlte er bei 37 von 285 Zielen, aus Berlin bei 46 von 195, während die Namen der
  // Orte unterwegs dastanden.)
  {
    const blatt = () => {
      const t = { font: '600 20px x', canvas: { width: 1024, height: 640 } };
      const breit = (x) => ({ width: String(x).length * Number(/(\d+)px/.exec(t.font)[1]) * 0.56 });
      return new Proxy(t, {
        get: (o, k) => (k in t ? t[k] : k === 'measureText' ? breit : k === 'createLinearGradient' ? () => ({ addColorStop: nop }) : nop),
        set: (o, k, v) => ((t[k] = v), true),
      });
    };
    let geprueft = 0;
    for (const [von, jeder] of [['Erlensee', 3], ['Berlin', 2], ['London', 4]]) {
      const start = findPlace(von);
      const ohne = [];
      for (let z = 0; z < places.length; z += jeder) {
        if (z === start) continue;
        const trip = new Trip({ rng: rng(7) });
        trip.reset(places[start].node, start);
        const nav = new NavModel(trip);
        const navi = new NaviScreen();
        navi.painter.renderStatic = nop; // (geprüft werden nur die Namen, nicht die Kacheln darunter)
        const st = { dark: false, nav: { model: nav, bidder: '', bid: '', clockMin: 600, visible: true, visited: {} } };
        for (let i = 0; i < 14; i++) {
          if (i === 2) trip.setTarget(z);
          const s = trip.s + 6;
          const q = trip.profile(s);
          trip.update(s, Math.min(Math.max(trip.section.kind === 'ab' ? 5.625 : J.L0, q.xmin), q.xmax));
          nav.update(0.25);
          navi.draw(blatt(), 0, 0, W, H, st, 0.25);
        }
        const o = [0, 0, 0];
        navi.tv.toScreen(PLACE_BY_INDEX[z].x, PLACE_BY_INDEX[z].y, o);
        if (navi.ov !== 'out' || !navi.ovFits || !(o[2] > 0 && o[0] > 0 && o[0] < W && o[1] > FOG_Y[1] + 6 && o[1] < H - 62)) continue;
        if (navi.tags.some((r) => overlap(r, [o[0] - 90, o[1] - 45, o[0] + 90, o[1] + 45]))) continue;
        geprueft++;
        if (!navi.prev.has('p' + z)) ohne.push(places[z].name);
      }
      ok(!ohne.length, `Überblick aus ${von}: Bei ${ohne.length} Zielen steht die Fahne ohne Namen da (${ohne.slice(0, 6).join(', ')})`);
    }
    ok(geprueft > 150, `Name des Ziels im Überblick: nur ${geprueft} Ziele geprüft`);
    console.log(`  Überblick des Navis: Name des Ziels an ${geprueft} Fahnen geprüft`);
  }
  globalThis.OffscreenCanvas = keep.O;
  globalThis.Path2D = keep.P;
  Warp.create = keep.create;
}

// --- Kacheln der großen Karte: gedeckelter Speicher, beim Schließen frei ---------------------------------------
{
  const { MapPainter, TILE_BYTES } = await import('../src/map/mapview.js');
  const O = globalThis.OffscreenCanvas;
  const made = [];
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => ((t[k] = v), true) });
  globalThis.OffscreenCanvas = class {
    constructor(w, h) {
      this.width = w;
      this.height = h;
      made.push(this);
    }
    getContext() {
      return ctx;
    }
  };
  const painter = new MapPainter({ theme: 'light', look: 'menu' });
  painter.renderStatic = () => {}; // gezählt wird nur der Speicher, nicht gemalt
  const live = () => made.reduce((a, c) => a + c.width * c.height * 4, 0);
  // großer Bildschirm (1920 × 1080 bei doppelter Pixeldichte: 512er-Kacheln), quer über die Karte geschoben
  const v = new View().set(0, 0, 40, 0, 1920, 1080);
  let most = 0;
  let screen = 0;
  for (let f = 0; f < 400; f++) {
    v.set(-300 + f * 1.5, -200 + (f % 50) * 2, 40, 0, 1920, 1080);
    painter.drawTiles(ctx, v, 2, Infinity);
    most = Math.max(most, live());
    if (!screen) screen = painter.tiles.size;
  }
  const MB = (b) => (b / 1048576).toFixed(0) + ' MB';
  ok(most <= TILE_BYTES + 8 * 512 * 512 * 4 + screen * 512 * 512 * 4, `große Karte: bis ${MB(most)} Kacheln (Bild ${screen} Kacheln)`);
  ok(most <= 110 * 1048576, `große Karte: ${MB(most)} Kacheln auf 1920 × 1080 (Bild mit Ring rund 90 MB, vorher über 200 MB)`);
  painter.trim(0);
  ok(painter.tiles.size === 0 && live() === 0, `große Karte: nach dem Schließen noch ${MB(live())} Kacheln`);
  ok(/stop\(\) \{\s*this\.painter\.trim\(0\);/.test(readFileSync(new URL('../src/ui/mapscreen.js', import.meta.url), 'utf8')), 'große Karte: stop() gibt die Kacheln nicht frei');
  globalThis.OffscreenCanvas = O;
  console.log(`  Kacheln der großen Karte: höchstens ${MB(most)} auf 1920 × 1080 (Bild ${screen} Kacheln), geschlossen 0`);
}

// --- Spielstand: alte Stände laden mit leeren Besuchen, Besuche zählen -----------------------------------------
{
  const store = new Map();
  globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  const { loadSave, storeSave } = await import('../src/save.js');
  store.set('mini-adam-tesla-navi-v1', JSON.stringify({ wallet: 12.5, upgrades: { akku: 1 }, stats: { runs: 3, totalKm: 42 } }));
  const old = loadSave();
  ok(old.wallet === 12.5 && old.stats.runs === 3 && old.upgrades.akku === 1 && !('totalKm' in old.stats), 'alter Spielstand verliert Werte (oder behält die Kilometer der klassischen Autobahn)');
  ok(old.visits && Object.keys(old.visits).length === 0, 'alter Spielstand: Besuche nicht leer');
  // recordVisit/visitSummary ohne DOM (mapscreen.js braucht für sie nur den Spielstand)
  globalThis.document = undefined;
  const { recordVisit, visitSummary } = await import('../src/ui/mapscreen.js');
  const ffm = places.findIndex((p) => p.name === 'Frankfurt am Main');
  recordVisit(old, ffm);
  recordVisit(old, ffm);
  recordVisit(old, places.findIndex((p) => p.cc !== 'DE'));
  ok(old.visits['Frankfurt am Main'] === 2, 'Besuche werden gezählt');
  storeSave(old);
  const again = loadSave();
  const sum = visitSummary(again.visits);
  ok(sum.idx.length === 2 && sum.countries === 2, 'Besuche nach dem Laden: ' + JSON.stringify(sum));
}

// --- Gefahrener Weg (NavModel.trail) über einen langen Stream: gleichmäßig ausgedünnt, der Anfang bleibt erhalten ---
{
  const nav = Object.create(NavModel.prototype);
  nav.trail = [];
  nav.trailKm = TRAIL.km;
  // 3.000 km in Schlangenlinien nach Norden, alle 20 m ein Bild; bei 1.000 und 2.000 km je eine Überfahrt (Sprung)
  let x = 0;
  let y = 0;
  let km = 0;
  const pts = [];
  const STEP = 0.02;
  let worst = 0;
  let worstAt = 0;
  let lenMax = 0;
  while (km < 3000) {
    const dir = 0.6 * Math.sin(km / 7) + 0.3 * Math.sin(km / 61);
    const u = STEP / kmPerUnit(y);
    x += Math.sin(dir) * u;
    y -= Math.cos(dir) * u;
    km += STEP;
    if (Math.abs(km - 1000) < STEP / 2 || Math.abs(km - 2000) < STEP / 2) y -= 30 / kmPerUnit(y); // 30 km übers Wasser
    nav.addTrail(x, y);
    lenMax = Math.max(lenMax, nav.trail.length);
    if (Math.abs(km - 60) < STEP / 2) pts.push([x, y]);
  }
  const T = nav.trail;
  let jumps = 0;
  for (let i = 2; i < T.length; i += 2) {
    if (Number.isNaN(T[i]) || Number.isNaN(T[i - 2])) {
      if (Number.isNaN(T[i])) jumps++;
      continue;
    }
    const g = Math.hypot(T[i] - T[i - 2], T[i + 1] - T[i - 1]) * kmPerUnit(T[i + 1]);
    if (g > worst) [worst, worstAt] = [g, i / 2];
  }
  ok(lenMax <= TRAIL.max + 6, `gefahrener Weg: ${lenMax} Zahlen, Grenze ${TRAIL.max}`);
  ok(jumps === 2, `gefahrener Weg: ${jumps} Sprünge statt 2`);
  // gleichmäßig: keine Lücke weit über dem Mindestabstand – auch nicht am Anfang
  // und nicht gröber als nötig: 3.000 km in die Punkte, die vor dem dichten Ende Platz haben
  const need = 3000 / ((TRAIL.max * TRAIL.keep - TRAIL.tail) / 2);
  ok(nav.trailKm <= 2 * need, `gefahrener Weg: Mindestabstand ${nav.trailKm.toFixed(2)} km, nötig wären ${need.toFixed(2)} km`);
  ok(worst <= nav.trailKm * 2.5, `gefahrener Weg: Lücke ${worst.toFixed(1)} km (Punkt ${worstAt}), Mindestabstand ${nav.trailKm.toFixed(2)} km`);
  // und der Weg nach 60 km ist noch da (ein Punkt höchstens einen Mindestabstand entfernt)
  const near = Math.min(...Array.from({ length: T.length / 2 }, (_, i) => (Number.isNaN(T[2 * i]) ? Infinity : Math.hypot(T[2 * i] - pts[0][0], T[2 * i + 1] - pts[0][1]) * kmPerUnit(T[2 * i + 1]))));
  ok(near <= nav.trailKm * 1.5, `gefahrener Weg: Bei km 60 liegt der nächste Punkt ${near.toFixed(1)} km weg`);
  // die letzten Kilometer bleiben dicht (das Navi zeigt sie aus der Nähe)
  let tailGap = 0;
  for (let i = T.length - 2; i >= T.length - 1000; i -= 2) tailGap = Math.max(tailGap, Math.hypot(T[i] - T[i - 2], T[i + 1] - T[i - 1]) * kmPerUnit(T[i + 1]));
  ok(tailGap <= TRAIL.km * 1.5, `gefahrener Weg: hinter dem Wagen Lücken bis ${tailGap.toFixed(2)} km`);
  console.log(`  Gefahrener Weg: 3.000 km in ${T.length / 2} Punkten, Mindestabstand ${nav.trailKm.toFixed(2)} km, größte Lücke ${worst.toFixed(2)} km, ${jumps} Überfahrten`);
}

if (fails) {
  console.log(fails + ' Fehler');
  process.exit(1);
}
console.log('Karte in Ordnung');
