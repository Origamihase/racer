// Berge voraus beim Fahren (Testfahrt des Eigentümers, gemeldet am 01.01.2027: „Manchmal versanken die Berge auf der
// Autobahn, wenn man sich näherte.“): node tools/bergfahrt-test.mjs
//
// Alle 2,5 km auf der Karte (auf der Autobahn gut alle 20 s) bekommt der Himmel den Horizont der neuen Gegend. Die Ketten
// standen nach 4 s ganz in der neuen Form. Ein Berg, der näher als 2,5 km kommt, gehört nicht mehr dazu (map/skyline.js):
// Genau vor ihm versank er voraus um über 5 Grad, im Bild gut 100 Bildpunkte. Jetzt geht jede Richtung ihr eigenes
// Tempo (world/sky.js KETTEN_TEMPO).
// Hier fährt ein Wagen ohne Grafik über echte Autobahnen (Trip, Course und Navi wie im Spiel). Gemessen wird, was im Blick
// nach vorn zu sehen ist: wie tief ein Kamm in derselben Himmelsrichtung in 4 und in 30 s sinkt (Grad vom Auge aus).
// 1. Voraus versinkt kein Berg, und keiner schießt empor.
// 2. Gegenprobe: Ist jede neue Gegend gleich ganz da (rasch, so war es bis zum 01.01.2027), schlägt dieselbe Messung an.
// 3. Die Ketten folgen trotzdem der Gegend: Am Ziel stehen sie neben dem Wagen wie dort gesetzt, voraus höchstens zu hoch.
// 4. Windräder auf dem Kamm voraus rutschen nicht vom Hang (Laptop, 01.01.2027, #686: Wo es in der nächsten Gegend keine
//    gibt, glitten sie in 2 bis 3 s vor dem stehenden Hang hinunter). Sie werden auf ihm langsam kleiner oder größer.
// 5. Im Regen sieht sie keiner, da sind sie nach wenigen Sekunden am Ziel.
import * as THREE from 'three';
import * as G from '../src/map/graph.js';
import * as shapes from '../src/map/shapes.js';
import { sectionWater } from '../src/map/crossings.js';
import { Trip } from '../src/game/trip.js';
import { Course, MapPlanner } from '../src/game/course.js';
import { curveTable } from '../src/curve.js';
import { NavModel } from '../src/map/navroute.js';
import { autoTarget } from '../src/world/xxl/plan.js';
import { loadLandscape } from '../src/map/landscape.js';
import { skyline } from '../src/map/skyline.js';
import { unproject } from '../src/map/mapview.js';
import { Sky } from '../src/world/sky.js';
import { HORIZON } from '../src/main/fahrt.js';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};
const GRAD = 180 / Math.PI;
const TAU = 2 * Math.PI;
await loadLandscape();

Sky.prototype.updateEnv = () => {}; // (das Bild für Spiegelungen braucht eine Grafikkarte)
const neuerHimmel = () => new Sky({ getRenderTarget: () => null, setRenderTarget() {}, compile() {}, domElement: { addEventListener() {} } }, new THREE.Scene());
/** Höhe des sichtbaren Kamms in der Himmelsrichtung a (Grad vom Auge aus): die höchste der drei Ketten, wie geblendet. */
function kamm(sky, a) {
  const P = sky.ridgeGeo.attributes.position.array;
  const Y0 = sky.ridgeGeo.attributes.aY0.array;
  const { s } = sky.hillBlend;
  const w = ((a % TAU) + TAU) % TAU;
  let hoch = 0;
  for (const L of sky.hillLayers) {
    // (ohne die Kronen der Bäume auf der nahen Kette; zwischen zwei Stützstellen die nächste)
    let i = 0;
    for (let j = L.angles.length - 1; j - i > 1;) {
      const k = (i + j) >> 1;
      if (L.angles[k] <= w) i = k;
      else j = k;
    }
    const v = L.v0 + i * L.rows + (L.woods ? 2 : L.rows - 1);
    const y = s < 1 ? Y0[v] + (P[3 * v + 1] - Y0[v]) * s : P[3 * v + 1];
    hoch = Math.max(hoch, Math.atan(y / L.R) * GRAD);
  }
  return hoch;
}

/** Fahrt über km Kilometer. Gibt die größten Änderungen voraus zurück und den Himmel am Ende mit seinem letzten Ziel. */
function fahrt(von, nach, km, rasch = false) {
  let keim = 7;
  const trip = new Trip({ rng: () => (keim = (keim * 16807) % 2147483647) / 2147483647 });
  const start = G.places[G.findPlace(von)];
  trip.reset(start.node, start.i);
  trip.setTarget(G.findPlace(nach));
  const course = new Course({ planner: new MapPlanner({ graph: G, shapes, water: sectionWater }) });
  const nav = new NavModel(trip);
  const sky = neuerHimmel();
  const dt = 0.1;
  const v = 130 / 3.6;
  const bilder = [];
  let wo = null;
  let gegenden = 0;
  let ring = null;
  for (const ende = trip.s + km * 1000; trip.s < ende;) {
    const s = trip.s + v * dt;
    trip.update(s, autoTarget(trip, null));
    const { psi } = course.fill(trip, s, curveTable, dt);
    nav.update(dt);
    sky.psi = psi;
    // wie main/fahrt.js xxlHorizon
    const { x, y } = nav.pose;
    const kpu = 111.32 * Math.cos(unproject(x, y).lat / GRAD);
    if (!wo || Math.hypot(x - wo.x, y - wo.y) * kpu >= HORIZON.km) {
      ring = skyline(x, y, HORIZON.n);
      sky.setSkyline(ring, !wo, null, rasch);
      wo = { x, y };
      gegenden++;
    }
    sky.stepHorizon(dt);
    if (trip.section.kind !== 'ab') bilder.length = 0;
    else bilder.push(psi);
    messen(sky, bilder, psi);
  }
  const { res } = messen;
  messen.res = null;
  return { ...res, sky, ring, gegenden, psi: sky.psi };
}
/** Jede halbe Sekunde auf der Autobahn: der Kamm in festen Himmelsrichtungen, verglichen mit dem vor 4 und vor 30 s. */
const FEST = 120; // alle 3 Grad
function messen(sky, bilder, psi) {
  const R = (messen.res ??= { sinkt4: 0, sinkt30: 0, waechst4: 0, radSinkt: 0, radWaechst: 0, raeder: 0, messungen: 0, n: 0, alt: [] });
  if (!bilder.length) R.alt = [];
  if (R.n++ % 5 || !bilder.length) return;
  // Windräder: die Spitze ihrer Blätter (Grad vom Auge aus)
  const spitze = sky.rotorSpots.map((r) => (Math.cos(r.a + psi) > Math.cos(30 / GRAD) ? Math.atan((r.pos.y + 44 * r.k) / Math.hypot(r.pos.x, r.pos.z)) * GRAD : NaN));
  for (const [i, r] of sky.rotorSpots.entries()) if (spitze[i] > 0 && r.k > 0.05) R.raeder++;
  const jetzt = new Float32Array(FEST).fill(NaN);
  for (let i = 0; i < FEST; i++) {
    const a = (i / FEST) * TAU;
    // voraus: 30 Grad zu beiden Seiten, im Bild (bei 16:9 reicht es auf jeder Seite 44 Grad weit)
    if (Math.cos(a + psi) > Math.cos(30 / GRAD)) jetzt[i] = kamm(sky, a);
  }
  jetzt.spitze = spitze;
  R.alt.push(jetzt);
  if (R.alt.length > 61) R.alt.shift();
  for (const [zurueck, sinkt] of [[8, 'sinkt4'], [60, 'sinkt30']]) {
    const alt = R.alt[R.alt.length - 1 - zurueck];
    if (!alt) continue;
    if (zurueck === 8) alt.spitze.forEach((h, i) => {
      const d = h - spitze[i];
      if (Number.isNaN(d)) return;
      R.radSinkt = Math.max(R.radSinkt, d);
      R.radWaechst = Math.max(R.radWaechst, -d);
    });
    for (let i = 0; i < FEST; i++) {
      const d = alt[i] - jetzt[i];
      if (Number.isNaN(d)) continue;
      R.messungen++;
      R[sinkt] = Math.max(R[sinkt], d);
      if (zurueck === 8) R.waechst4 = Math.max(R.waechst4, -d);
    }
  }
}

const zahl = (x) => x.toFixed(2).replace('.', ',');
for (const [von, nach, km] of [['München', 'Innsbruck', 60], ['Kassel', 'Würzburg', 60]]) {
  const neu = fahrt(von, nach, km);
  const frueher = fahrt(von, nach, km, true);
  const was = `${von} nach ${nach}`;
  console.log(`  ${was}: voraus sinkt ein Kamm höchstens ${zahl(neu.sinkt4)}° in 4 s und ${zahl(neu.sinkt30)}° in 30 s (früher ${zahl(frueher.sinkt4)}° und ${zahl(frueher.sinkt30)}°), er wächst höchstens ${zahl(neu.waechst4)}° in 4 s (früher ${zahl(frueher.waechst4)}°)`);
  ok(neu.gegenden > 30 && neu.messungen > 10000, `${was}: nur ${neu.gegenden} neue Gegenden und ${neu.messungen} Messungen`);
  ok(neu.sinkt4 < 1 && neu.sinkt30 < 2, `${was}: Voraus versinkt ein Berg um ${zahl(neu.sinkt4)}° in 4 s, um ${zahl(neu.sinkt30)}° in 30 s`);
  ok(neu.waechst4 < 2, `${was}: Voraus schießt ein Berg um ${zahl(neu.waechst4)}° in 4 s empor`);
  ok(frueher.sinkt4 > 3, `${was}: Gegenprobe, die Messung findet das Versinken von früher nicht (${zahl(frueher.sinkt4)}° in 4 s)`);
  console.log(`  ${was}: die Spitze eines Windrads sinkt voraus höchstens ${zahl(neu.radSinkt)}° in 4 s (früher ${zahl(frueher.radSinkt)}°) und steigt höchstens ${zahl(neu.radWaechst)}° (früher ${zahl(frueher.radWaechst)}°), ${neu.raeder} gesehen`);
  ok(neu.raeder > 100 && neu.radSinkt < 1 && neu.radWaechst < 2, `${was}: Voraus rutscht ein Windrad um ${zahl(neu.radSinkt)}° in 4 s hinunter oder schießt um ${zahl(neu.radWaechst)}° empor (${neu.raeder} gesehen)`);
  // (das letzte Ziel zu Ende: stehen bleiben, 20 s reichen neben dem Wagen)
  const soll = neuerHimmel();
  soll.setSkyline(neu.ring, true);
  for (let i = 0; i < 200; i++) neu.sky.stepHorizon(0.1);
  let daneben = 0;
  let tief = 0;
  for (let i = 0; i < 360; i++) {
    const d = kamm(neu.sky, i / GRAD) - kamm(soll, i / GRAD);
    if (Math.cos(i / GRAD + neu.psi) < Math.cos(110 / GRAD)) daneben = Math.max(daneben, Math.abs(d));
    tief = Math.min(tief, d);
  }
  ok(daneben < 0.1 && tief > -0.1, `${was}: Am Ende weichen die Ketten neben und hinter dem Wagen um ${zahl(daneben)}° von der Gegend ab, irgendwo fehlen ${zahl(-tief)}°`);
}

// Regen: Die Alpen stehen noch da, der Wagen ist längst in Hamburg
{
  const ring = (lat, lon) => skyline(lon, -Math.log(Math.tan(Math.PI / 4 + lat / GRAD / 2)) * GRAD, HORIZON.n);
  const kamera = new THREE.PerspectiveCamera();
  const rest = (regen) => {
    const sky = neuerHimmel();
    sky.setSkyline(ring(47.49, 11.1), true);
    sky.setSkyline(ring(53.55, 10));
    sky.setOvercast(regen);
    for (let i = 0; i < 200; i++) sky.update(0.1, kamera, 0, 0);
    return !!sky.ziel || sky.hillBlend.moving || sky.hillBlend.job >= 0;
  };
  ok(rest(0) && !rest(1), 'Im Regen sind die Ketten nach 20 s nicht am Ziel, oder sie sind es auch bei klarem Himmel schon');
}

if (fails) {
  console.error(`\n✗ bergfahrt-test: ${fails} von ${checks} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
console.log(`✓ bergfahrt-test: ${checks} Prüfungen`);
