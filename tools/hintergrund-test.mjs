// Hintergrund beim Fahren (Testfahrt 16.12.2026: „ein Windrad wurde wild von links nach rechts im Hintergrund
// verschoben“, „Ich fuhr auf der Autobahn in einer Kurve und der Hintergrund hat sich viel zu schnell bewegt“).
//
// Die Welt wird entlang des Wegs gezeichnet, den der Spieler fährt (course.fill, src/curve.js). Ändert sich der Weg
// voraus (ein neues Navi-Ziel, ein anderer Zweig an einer Gabelung), blendet die Tabelle über. Was weit voraus und
// neben der Straße steht (Windräder bis 700 m daneben), zieht dabei um den Fahrer herum. Bis 16.12.2026 dauerte das
// gut eine Sekunde, und eine neue Änderung mitten in einer Überblendung setzte beim Stand vor ihr wieder an: Die
// Welt sprang. Hier fährt ein Spieler (Trip und Course wie in tools/course-test.mjs, ohne Browser) mit 130 km/h und
// 30 Bildern je Sekunde über die Autobahn an Gabelungen vorbei, auf drei Arten:
//   spät          folgt dem Navi, wechselt aber erst 130 m vor der Gabelung in den Verzögerungsstreifen
//   Zielwechsel   folgt dem Navi (Spurwechsel 230 m davor), und gut 1 km vor jeder Gabelung bietet der Chat ein neues Ziel
//   auslassen     bleibt in der rechten Spur, auch wo das Navi abfahren will (der Weg ändert sich an der Gabelung)
// Gemessen wird Bild für Bild, wie weit feste Punkte an der Strecke (150 bis 2000 m voraus, bis 600 m daneben, im
// Bild, näher als 1300 m und nicht in der Rückfaltung) gegenüber der Fahrt des Autos springen: in Pixeln bei 1920
// Bildpunkten Breite (Blickwinkel 58° hoch, src/main.js). Bis 16.12.2026: spät 21,5, Zielwechsel 454, auslassen 88.
// Ohne Überblendung bleibt die Welt starr, auch was tief innen in einer Kurve zum Mittelpunkt hin gestaucht ist (U0 in
// src/curve.js; höchstens GRENZE_INNEN): Die Stützstellen der Tabelle stehen fest in der Welt (tafelLage in
// course.js). Bis zur Testfahrt vom 16.12.2026 glitten sie mit dem Spieler, und weil die Stauchung empfindlich an der
// Krümmung zwischen ihnen hängt, ruckelte das Gestauchte auf der Autobahn bis 1,4 Pixel je Bild, in den engen
// Schleifen der Autobahnkreuze bis 11,5.
//
// Dazu: Die Überblendung rechnet mit Abschriften aus src/curve.js (course.js lädt keine Grafik), die gleich bleiben
// müssen.
import { Vector3 } from 'three';
import * as G from '../src/map/graph.js';
import * as shapes from '../src/map/shapes.js';
import { sectionWater } from '../src/map/crossings.js';
import { Trip, J } from '../src/game/trip.js';
import * as C from '../src/game/course.js';
import * as CV from '../src/curve.js';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 30) console.log('FEHLER:', msg);
  }
};
const fix = (v, n = 1) => (Number.isFinite(v) ? v.toFixed(n).replace('.', ',') : String(v));

// --- Abschriften aus src/curve.js ---------------------------------------------------------------------------------
const B = C.BLEND || {};
ok(B.u0 === CV.CURVE_U0, `BLEND.u0 (${B.u0}) muss U0 aus src/curve.js sein (${CV.CURVE_U0})`);
ok(CV.CURVE_FOLD && B.fold === CV.CURVE_FOLD.hi, `BLEND.fold (${B.fold}) muss FOLD.hi aus src/curve.js sein`);
if (typeof C.innenLage === 'function') {
  let most = 0;
  for (const k of [-1 / 60, -1 / 300, -1 / 1200, 1 / 1200, 1 / 300, 1 / 60]) {
    for (const xr of [0, 7.25]) for (let x = -900; x <= 900; x += 7.5) most = Math.max(most, Math.abs(C.innenLage(x, k, xr) - CV.curveOffset(x, k, xr)));
  }
  ok(most < 1e-9, `innenLage (course.js) weicht von curveOffset (curve.js) um ${most} m ab`);
} else ok(false, 'course.js hat kein innenLage');

// --- Fahrten ------------------------------------------------------------------------------------------------------
function rng(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let x = t;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
/** Pixel je Bogenmaß in der Bildmitte: 960 Bildpunkte auf tan(halber Blickwinkel quer) bei 16:9 und 58° hoch. */
const HALB = Math.atan(Math.tan((29 * Math.PI) / 180) * (16 / 9));
const PXR = 960 / Math.tan(HALB);
const TARGETS = ['Köln', 'Hamburg', 'Hannover', 'Kassel', 'Würzburg', 'München', 'Nürnberg', 'Stuttgart', 'Berlin', 'Leipzig', 'Dresden', 'Frankfurt am Main'];
/** feste Punkte an der Strecke: d voraus, x daneben */
const PTS = [];
for (let d = 150; d <= 2000; d += 50) for (const x of [-600, -300, -100, 0, 100, 300, 600]) PTS.push([d, x]);
const RECHTS = 5.625;

/** Art des gezeichneten Abschnitts an der Weg-Stelle s. */
function abschnitt(course, s) {
  for (let k = 0; k < course.nSegs; k++) {
    const g = course.segs[k];
    if (g.s0 <= s && g.s1 > s) return g.sec.kind;
  }
  return '?';
}

/**
 * Eine Fahrt über n Gabelungen. Gibt den größten Sprung (Pixel je Bild) zurück, wo er war, und wie viele Gabelungen
 * gefahren wurden.
 */
function fahrt(art, n = 12) {
  const r = rng(7);
  const trip = new Trip({ rng: r });
  const course = new C.Course({ planner: new C.MapPlanner({ graph: G, shapes, water: sectionWater }) });
  let ti = 0;
  const nextTarget = () => {
    for (let g = 0; g < TARGETS.length; g++) {
      const pi = G.findPlace(TARGETS[ti++ % TARGETS.length]);
      if (pi >= 0 && pi !== trip.target && trip.distances().toPlace(pi).cost < Infinity) return trip.setTarget(pi);
    }
  };
  nextTarget();
  const v = 130 / 3.6;
  const dt = 1 / 30;
  const step = v * dt;
  const V = new Vector3();
  const F = {};
  const alt = new Float64Array(PTS.length * 2);
  const res = { px: 0, wo: '', innen: 0, innenWo: '', kreuz: 0, kreuzWo: '', gabeln: 0, bilder: 0, ueber3: 0 };
  const gesehen = new Set();
  const neuesZiel = new Set();
  let x = J.L0;
  let xVon = RECHTS;
  let xNach = RECHTS;
  let spurT = 1;
  for (let bild = 0; res.gabeln <= n && bild < 200000; bild++) {
    const s = trip.s + step;
    const sec = trip.section;
    let soll = sec.kind === 'ab' ? RECHTS : J.L0;
    const f = sec.kind === 'ab' ? sec.fork : null;
    if (f && !f.taken && !f.forced) {
      const vor = f.s - s;
      const plan = trip.planFor(f);
      if (art === 'Zielwechsel' && vor < 1150 && vor > 1000 && !neuesZiel.has(f)) {
        neuesZiel.add(f);
        nextTarget();
      }
      if (vor < 2000 && !gesehen.has(f)) {
        gesehen.add(f);
        res.gabeln++;
      }
      if (plan === 'exit') {
        if (art === 'spät' && vor < 130) soll = J.L0;
        if (art === 'Zielwechsel' && vor < 230) soll = J.L0;
      }
    }
    // Spurwechsel in 2 s
    if (soll !== xNach) {
      xVon = x;
      xNach = soll;
      spurT = 0;
    }
    spurT = Math.min(1, spurT + dt / 2);
    x = xVon + (xNach - xVon) * (spurT * spurT * (3 - 2 * spurT));
    const p0 = trip.profile(s);
    const xc = Math.min(Math.max(x, p0.xmin), p0.xmax);
    // vor dem neuen Bild: wo die Punkte im alten Bild stehen, gesehen vom neuen Platz des Autos
    const messen = bild > 2;
    if (messen) {
      V.set(0, 0, -step);
      CV.curvePoint(V);
      const ox = V.x;
      const oz = V.z;
      CV.curveAt(step, F);
      const c = Math.cos(-F.th);
      const sn = Math.sin(-F.th);
      for (let i = 0; i < PTS.length; i++) {
        V.set(PTS[i][1], 0, -(PTS[i][0] + step));
        CV.curvePoint(V);
        const wx = V.x - ox;
        const wz = V.z - oz;
        alt[2 * i] = c * wx + sn * wz;
        alt[2 * i + 1] = -sn * wx + c * wz;
      }
    }
    trip.update(s, xc);
    if (trip.target < 0) nextTarget();
    course.fill(trip, s, CV.curveTable, dt);
    if (!messen) continue;
    res.bilder++;
    const blendet = course.blend < 1;
    let bildMax = 0;
    for (let i = 0; i < PTS.length; i++) {
      const [d, px] = PTS[i];
      V.set(px, 0, -d);
      CV.curvePoint(V);
      // nur, was im Bild ist, nicht im Dunst verschwindet und nicht unter den Boden gefaltet ist
      if (Math.abs(Math.atan2(V.x, -V.z)) > HALB || -V.z < 20) continue;
      const weit = Math.hypot(V.x, V.z) || 1;
      if (weit > 1300 || weit < 0.32 * d) continue;
      const sprung = (Math.hypot(V.x - alt[2 * i], V.z - alt[2 * i + 1]) / weit) * PXR;
      bildMax = Math.max(bildMax, sprung);
      const wo = () => `${d} m voraus, ${px} m daneben, bei s=${Math.round(s)} (${sec.kind}), Überblendung ${fix(course.blend, 2)} von ${fix(course.blendT)} s`;
      // innen gestaucht (ohne Überblendung): auf welcher Straße liegt der Punkt?
      CV.curveAt(d, F);
      if (!blendet && (F.xr - px) * F.k > CV.CURVE_U0) {
        const g = abschnitt(course, s + d);
        if (g === 'ab') {
          if (sprung > res.innen) [res.innen, res.innenWo] = [sprung, wo()];
        } else if (sprung > res.kreuz) [res.kreuz, res.kreuzWo] = [sprung, `${wo()}, ${g}`];
      } else if (sprung > res.px) [res.px, res.wo] = [sprung, wo()];
    }
    if (bildMax > 3) res.ueber3++;
  }
  return res;
}

// B254 Bad Salzschlirf → Fulda. Erst auf der Geraden nennt der Chat Alsfeld als Ziel.
// Dadurch geht es nach Fulda in der Gegenrichtung weiter. Der Ort liegt schon im Bild.
// Zwei Ebenen im Bild: derselbe Punkt am Ortsrand und die Richtung der Hügel und Windräder
// (Sky.turn erhält den Kurs psi). Auch wenn der Ort schon ruhig steht, darf das Gebot die
// Gerade darunter nicht nachträglich in eine enge Kurve verwandeln.
function ortsrand(zuschlag) {
  const start = G.places[G.findPlace('Bad Salzschlirf')].node;
  const trip = new Trip({ start, rng: rng(2) });
  const course = new C.Course({ planner: new C.MapPlanner({ graph: G, shapes, water: sectionWater }) });
  const ziel = G.findPlace('Alsfeld');
  const ort = G.findPlace('Fulda');
  const punkt = new Vector3();
  const bild = [];
  const dt = 1 / 30;
  let fulda = null;
  for (let s = 0; s < 6000; s += (100 / 3.6) * dt) {
    if (s >= zuschlag && trip.target < 0) trip.setTarget(ziel);
    trip.update(s, J.L0);
    const { psi } = course.fill(trip, s, CV.curveTable, dt);
    if (s >= 820 && s < 1100) {
      fulda ??= trip.cur.sections.find((a) => a.kind === 'stadt' && a.place === ort);
      punkt.set(0, 0, s - (fulda.s0 + fulda.len * 0.6));
      CV.curvePoint(punkt);
      bild.push({ ort: PXR * Math.atan2(punkt.x - J.L0, -punkt.z), himmel: PXR * psi });
    }
    if (s >= 1100 && zuschlag === Infinity) break;
    if (trip.section.kind === 'stadt' && trip.section.place === ziel) break;
  }
  if (zuschlag !== Infinity) ok(trip.section.place === ziel, 'B254: Das spätere Ziel Alsfeld wurde nicht erreicht');
  return bild;
}
const gerade = ortsrand(Infinity);
for (const bei of [640, 820]) {
  const neu = ortsrand(bei);
  ok(neu.length === gerade.length && neu.length > 200, `B254: unvollständige Fahrt bei ${bei} m`);
  for (const was of ['ort', 'himmel']) {
    const versatz = Math.max(...neu.map((x, i) => Math.abs(x[was] - gerade[i][was])));
    ok(versatz < 1, `B254: Gebot bei ${bei} m verschiebt ${was === 'ort' ? 'Fulda' : 'den Horizont'} um ${fix(versatz)} Pixel`);
  }
}

// Gegenprobe für dieselbe Änderung an einer Auffahrt. Hielte der Planer hier den alten Bogen
// fest, käme der Wagen auf der A49 um 174° bzw. 107° gegen die neue Kartenrichtung gedreht an.
for (const [von, nach, neu, art] of [
  ['Alsfeld', 'Fulda', 'Seesen', 'conn'],
  ['Fulda', 'Alsfeld', 'Edertal', 'stadt'],
]) {
  const place = G.findPlace(von);
  const trip = new Trip({ start: G.places[place].node, place, rng: rng(1000) });
  const planner = new C.MapPlanner({ graph: G, shapes, water: sectionWater });
  const course = new C.Course({ planner });
  const ziel = G.findPlace(nach);
  trip.setTarget(ziel);
  let wechsel = false;
  let winkel = Infinity;
  for (let s = 0; s < 12000; s += 2) {
    const a = trip.section;
    if (!wechsel && a.kind === art && (art === 'stadt' ? a.place === ziel && s >= a.s0 + 300 : s >= a.s0 + 30)) {
      trip.setTarget(G.findPlace(neu));
      wechsel = true;
    }
    const f = a.fork;
    trip.update(s, f && trip.planFor(f) === 'exit' && f.s - s < 230 ? J.L0 : RECHTS);
    const { psi } = course.fill(trip, s, null, 2 / 30);
    if (!wechsel || trip.section.kind !== 'ab') continue;
    const ab = psi - planner.headStart(trip.section.de);
    winkel = (Math.abs(Math.atan2(Math.sin(ab), Math.cos(ab))) * 180) / Math.PI;
    ok(trip.target === G.findPlace(neu) && G.deRoad(trip.section.de).label === 'A49', `Falsche Auffahrt oder falsches Ziel nach Gebot für ${neu}`);
    break;
  }
  ok(winkel < 1, `A49 Richtung ${neu}: Winkel zur Karte an der Auffahrt ${fix(winkel)}°`);
}

// Pixel je Bild: wer dem Navi folgt, sieht nur ein sanftes Ziehen; wer eine Ausfahrt auslässt, deren Weg sich an der
// Gabelung ändert, ein schnelleres (die Überblendung muss fertig sein, bevor er der Änderung nahekommt)
const GRENZE = { spät: 6, Zielwechsel: 6, auslassen: 25 };
const GRENZE_INNEN = 0.3;
for (const art of Object.keys(GRENZE)) {
  const t0 = performance.now();
  const r = fahrt(art);
  ok(r.gabeln >= 12, `${art}: nur ${r.gabeln} Gabelungen gefahren`);
  ok(r.px <= GRENZE[art], `${art}: der Hintergrund springt um ${fix(r.px)} Pixel in einem Bild (höchstens ${GRENZE[art]}), ${r.wo}`);
  ok(r.innen <= GRENZE_INNEN, `${art}: was innen in einer Autobahnkurve gestaucht ist, ruckelt um ${fix(r.innen, 2)} Pixel (höchstens ${fix(GRENZE_INNEN)}), ${r.innenWo}`);
  ok(r.kreuz <= GRENZE_INNEN, `${art}: was innen in einer Schleife oder Rampe gestaucht ist, ruckelt um ${fix(r.kreuz, 2)} Pixel (höchstens ${fix(GRENZE_INNEN)}), ${r.kreuzWo}`);
  console.log(
    `${art}: ${r.gabeln} Gabelungen, ${r.bilder} Bilder, größter Sprung ${fix(r.px)} Pixel je Bild (${r.wo}), ${r.ueber3} Bilder über 3 Pixel; ` +
      `innen gestaucht auf der Autobahn höchstens ${fix(r.innen, 2)}, in Kreuz und Rampe ${fix(r.kreuz, 2)} Pixel (${r.kreuzWo}), ${fix((performance.now() - t0) / 1000)} s`,
  );
}

console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);
