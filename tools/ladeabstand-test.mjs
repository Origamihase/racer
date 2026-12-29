// #541. Beim Rückwärtsfahren an der Säule bleibt player.s im Spiel vorn. Deshalb den
// gezeichneten Wagen (stopRun.q) mit der wirklichen Lage der Folger vergleichen, Bild für Bild.
import assert from 'node:assert/strict';
import { Group, Matrix3, Matrix4, PerspectiveCamera, Vector3 } from 'three';
import { OBB } from 'three/addons/math/OBB.js';
import { buehne } from './lib/verkehrslabor.mjs';
import { Trip } from '../src/game/trip.js';
import * as kamera from '../src/main/kameras.js';
import { findPlace } from '../src/map/graph.js';
import { setSceneContext } from '../src/scenes/context.js';
import { hookStop, stopBegin, stopPlace, stopRun, stopTick } from '../src/scenes/stop.js';
import { mulberry32 } from '../src/util.js';
import { BUCHT, STOP, ladeGrenze, stopPlan } from '../src/world/xxl/charge.js';
import { UnsereStrasse } from '../src/world/xxl/mitverkehr.js';
import { Arrival, autoTarget } from '../src/world/xxl/plan.js';

globalThis.window ??= { innerWidth: 1920, innerHeight: 1080 };
const nix = () => {};
const ziel = findPlace('Hanau');
const trip = new Trip({ rng: mulberry32(44) });
trip.setTarget(ziel);
for (let i = 0; i < 20000 && !(trip.section.kind === 'stadt' && trip.section.place === ziel && !trip.section.start); i++) trip.update(trip.s + 5, autoTarget(trip));
const sec = trip.section;
assert.equal(sec.place, ziel);
const shear = new Map();
trip.shearsInto(shear);
const town = { group: new Group(), charge: { group: new Group(), set: nix, plug: nix }, plan: { items: [] } };
const m = {
  ...kamera, camera: new PerspectiveCamera(), fxState: {}, xxl: { town: () => town },
  cockpit: { root: new Group(), placeCamera: nix }, audio: { gear: nix, unplug: nix }, adamDo: nix,
  tesla: { root: new Group(), port: () => ({ pos: new Vector3(), normal: new Vector3(), set: nix }), setWindow: nix },
  popStand: { show: nix, end: nix },
};
setSceneContext(m);
const kasten = (p, x, s, yaw) => new OBB(new Vector3(x, 0, s), new Vector3(p.w / 2, 1, p.len / 2),
  new Matrix3().setFromMatrix4(new Matrix4().makeRotationY(yaw)));
let bilder = 0;
function fahrt(view, kind, hz, versatz, eng = false, front = null, gier = 0, lkwVorn = false) {
  const name = [view, kind, hz, versatz, eng, front, gier, lkwVorn, BUCHT.zwang].join('/');
  const dt = 1 / hz;
  const { P, tr, auto, env } = buehne();
  const arrival = new Arrival();
  arrival.hold = true;
  sec.charged = false;
  tr.strasse = new UnsereStrasse({ trip, shear, arrival, towns: { items: new Map() } });
  const halt = sec.s0 + sec.postAt.halt + (versatz ?? 0);
  const v = 20 / 3.6;
  const steht = eng || front !== null || lkwVorn;
  const los = steht ? halt : halt - 50;
  let t = 0, zeit = 0;
  Object.assign(m, { view, traffic: tr, game: { player: P, akku: { sceneT: () => zeit } } });
  m.xxl.arrival = arrival;
  hookStop();
  const wagen = (d, art) => {
    const c = auto(los - d, 4, steht ? 0 : 20, { kind: art, wunsch: 85 });
    c.x = tr.wegSpur(c.s);
    tr.hinaus(c);
    return c;
  };
  const folger = wagen(eng && front === null ? 6.6 : 25, kind);
  const letzter = wagen(80, 'lkw');
  function fahre(s, tempo, x = 9) {
    Object.assign(P, { x, s, speed: tempo, v: tempo });
    const ziel = tr.strasse.rangierHalt(P);
    if (ziel !== null) assert(Number.isFinite(ziel.s) && Number.isFinite(ziel.speed), name + ' Bremsziel ohne Ort oder Tempo');
    if (tr.strasse.ladeHalt !== null) {
      assert.equal(ziel.s, tr.strasse.ladeHalt);
      assert.equal(ziel.speed, 0, name + ' Haltepunkt zieht mit');
    }
    t += dt;
    const ev = tr.update(dt, t, P, env);
    assert(!ev.some((e) => e.type === 'crash'), name + ' Rempler');
    assert(tr.cars.includes(letzter), name + ' entfernt Unbeteiligten');
    bilder++;
  }
  if (versatz === null) {
    for (let s = los; s < halt + 42; s += v * dt) {
      fahre(s, v);
      assert(folger.speed > 0.2 && folger.acc >= -5, name + ' hält beim Vorbeifahren an');
    }
    return;
  }
  if (!steht) {
    const bremse = halt - v * v / 5;
    for (let s = los; s < bremse; s += v * dt) fahre(s, v);
    for (let rest = v / 2.5; rest > 0; rest -= dt) fahre(halt - 1.25 * rest ** 2, rest * 2.5);
  }
  for (let i = 0; i < hz; i++) fahre(halt, 0);
  const plan = stopPlan(sec, P.s, P.x);
  if (front !== null) {
    // Beim Start der Szene steht die Front über der hintersten Stelle des Bogens. Weiter
    // links kann trotzdem Platz sein. Im Linksverkehr schwenkt der Tesla in die Nachbarbucht.
    folger.s = sec.s0 + ladeGrenze(plan.u, plan.links, P) + front - folger.len / 2;
    folger.x = tr.wegSpur(folger.s);
    folger.speed = 0;
    if (gier) {
      // Nach dem Megafon bleibt er rechts neben dem Bogen leicht schräg stehen.
      folger.x = 9.6882;
      folger.quer = folger.x - tr.wegSpur(folger.s);
      folger.gier = gier;
    }
  }
  // Wolfsburg: 24 m vor dem Haltepunkt steht Adam 5 m hinter einem Lkw. Ohne Prüfung
  // des Vorrollwegs fuhr er beim Laden mitten durch den langsam anfahrenden Lkw.
  const davor = lkwVorn ? wagen(-22, 'lkw') : null;
  if (davor) {
    davor.s = P.s + (P.len + davor.len) / 2 + 5;
    davor.x = tr.wegSpur(davor.s);
  }
  const stand = { section: sec, s: P.s, x: P.x, stop: -1, post: -1 };
  let ort = arrival.charge(stand, 0);
  if (davor) {
    assert(!ort && plan.creep, name + ' rollt zu früh los');
    for (let i = 0; !ort && i < hz * 20; i++) {
      assert(arrival.wartet && !arrival.held && !sec.charged, name + ' bucht beim Warten');
      fahre(halt, 0);
      ort = arrival.update(stand, [], P.speed, t);
    }
    assert(tr.cars.includes(davor) && davor.s - davor.len / 2 >= halt + 24 + P.len / 2 + 0.5, name + ' Lkw noch im Weg');
  }
  assert(ort && ort.sec === sec, name + ' keine Ladesäule');
  m.game.charging = { ...ort, plan };
  stopBegin(m.game.charging);
  assert.equal(stopRun.inside, view === 'cockpit', name + ' alte Kamera im ersten Bild');
  if (front !== null) assert.equal(!!stopRun.hindernisse, !plan.creep && eng, name + ' falscher Schnitt vor R');
  let entfernt = false, zuletztSichtbar = 0;
  for (let i = 0; i * dt < plan.end; i++) {
    zeit = i * dt;
    if (zeit >= plan.roll) arrival.reset();
    if (i) {
      fahre(P.s, 0, P.x);
      stopTick();
    }
    stopPlace(dt);
    if (zeit >= plan.c + 0.4 && zeit < plan.d0 - 0.25) assert.equal(m.fxState.fade, 0, name + ' Blende dauert zu lang');
    if (!tr.cars.includes(folger) && !entfernt) {
      assert(eng && zeit < plan.c + STOP.shift && m.fxState.fade === 1, name + ' sichtbarer Wagen entfernt');
      entfernt = true;
    }
    // Bei einem Ruckler rechnet main.frame bis zu 0,25 s am Stück und zeichnet nur das letzte Bild.
    // Vom letzten sichtbaren Bild mit Hintermann darf es keinen direkten Sprung ins erste ohne ihn geben.
    if (eng && zeit < plan.c + STOP.shift && m.fxState.fade < 1) {
      if (!entfernt) zuletztSichtbar = zeit;
      else assert(zeit - zuletztSichtbar > 0.25, name + ' Ruckler übergeht das Schwarz');
    }
    const q = stopRun.q;
    const tesla = kasten(P, q.x, sec.s0 + q.u, q.yaw);
    for (const c of tr.cars) assert(!tesla.intersectsOBB(kasten(c, c.x, c.s, c.gier)), name + ' Überdeckung bei ' + zeit);
    if (!eng && zeit < plan.d0 - 0.25) assert.equal(m.fxState.fade, 0, name + ' unnötiger Schnitt');
  }
  assert.equal(entfernt, eng, name + ' falscher Hintermann');
  m.game.charging = null;
  stopTick();
  assert(!stopRun.on && P.speed > 0, name + ' Übergabe fehlt');
  const ab = P.s;
  for (let i = 1; i <= 12 * hz; i++) fahre(ab + i * dt * 8, 8);
  assert(letzter.speed > 0 && (eng || folger.s > halt), name + ' bleibt nach dem Ausparken stehen');
}

try {
  for (const links of [false, true]) {
    BUCHT.zwang = links;
    for (const view of ['cockpit', 'drone']) for (const [kind, hz] of [['kombi', 30], ['lkw', 15]]) {
      for (const versatz of [null, -20, 0, 5]) fahrt(view, kind, hz, versatz);
      fahrt(view, kind, hz, -24, false, null, 0, true);
      fahrt(view, 'kombi', hz, 0, true);
      fahrt(view, 'kombi', hz, 8, false, 0.054, 0.000472);
      // Die Ecke steht 63 cm vor der Grenze. Gerade wäre der Weg frei, schräg reicht die Reserve nicht.
      fahrt(view, 'kombi', hz, 8, true, 0.63, -0.045);
      for (const plus of [-1, 5]) {
        fahrt(view, kind, hz, plus, false, kind === 'kombi' ? 1 : 0.5);
        fahrt(view, kind, hz, plus, true, 3.5);
      }
    }
  }
} finally {
  BUCHT.zwang = null;
}
console.log('An der Ladesäule in Hanau samt Weiterfahrt, ' + bilder + ' Bilder');
