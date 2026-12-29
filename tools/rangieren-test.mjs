// #541. Wer von der Autobahn mit in den Ort fährt, darf beim Vorziehen nicht den Rückweg
// in die Parklücke zustellen. Im Cockpit bleiben alle drei Wagen hinter Mini Adam sichtbar.
// Mit der echten Fahrt in die Bucht und hinaus, ohne den Verkehr am Szenenwechsel abzuräumen.
import assert from 'node:assert/strict';
import { buehne } from './lib/verkehrslabor.mjs';
import { Trip } from '../src/game/trip.js';
import { places, findPlace } from '../src/map/graph.js';
import { mulberry32 } from '../src/util.js';
import { buchtOf } from '../src/world/xxl/plan.js';
import { UnsereStrasse } from '../src/world/xxl/mitverkehr.js';
import { parkfahrt } from '../src/world/xxl/parkfahrt.js';

const ort = places[findPlace('Hanau')];
const trip = new Trip({ start: ort.node, place: ort.i, rng: mulberry32(44) });
const sec = trip.section;
const b = buchtOf(sec);
const shear = new Map();
trip.shearsInto(shear);

// Auch bei eingeschlagenem Lenkrad müssen die Rechtecke der Karosserien getrennt bleiben.
// Auf den beiden Achsen jedes Wagens die halben Ausdehnungen vom Abstand der Mitten abziehen.
function getrennt(p, yaw, c) {
  const x = c.x - p.x, s = c.s - p.s;
  const sin = Math.abs(Math.sin(c.gier - yaw)), cos = Math.abs(Math.cos(c.gier - yaw));
  const frei = (a, u, v) =>
    Math.abs(x * Math.cos(a) - s * Math.sin(a)) > (u.w + v.w * cos + v.len * sin) / 2 ||
    Math.abs(s * Math.cos(a) + x * Math.sin(a)) > (u.len + v.len * cos + v.w * sin) / 2;
  return frei(yaw, p, c) || frei(c.gier, c, p);
}

let bilder = 0;
function fahrt(kind, kmh, hz, regen, halt, x, vorbei = 0) {
  const wo = [kind, kmh, hz, regen, halt, x, vorbei].join('/');
  const { tr, P, auto, env } = buehne();
  env.rain = regen;
  const arrival = { held: null };
  tr.strasse = new UnsereStrasse({ trip, shear, arrival, towns: { items: new Map() } });
  const dt = 1 / hz, v = kmh / 3.6;
  const ziel = (halt ?? b.s1) + vorbei;
  const bremszeit = v / 2.5;
  const los = ziel - 30 - v * bremszeit / 2;
  const wagen = (d, art) => {
    const c = auto(los - d - 2 * v, 4, Math.min(30, kmh), { kind: art, wunsch: art === 'lkw' ? 85 : 130 });
    c.x = tr.wegSpur(c.s);
    tr.hinaus(c);
    return c;
  };
  const reihe = [wagen(18, kind), wagen(55, 'kompakt'), wagen(100, 'lkw')];
  let t = 0;
  function bild(s, quer, tempo, yaw = 0) {
    P.s = s;
    P.x = quer;
    P.speed = Math.abs(tempo);
    P.v = tempo;
    const vorher = reihe.map((c) => c.s);
    t += dt;
    bilder++;
    const ev = tr.update(dt, t, P, env);
    assert(!ev.some((e) => e.type === 'crash'), wo + ' Rempler bei ' + t);
    assert(getrennt(P, yaw, reihe[0]), wo + ' Karosserien überdecken sich bei ' + t);
    reihe.forEach((c, i) => {
      assert(tr.cars.includes(c) && c.weg && c.v.group.visible, wo + ' Wagen fehlt');
      assert(c.s >= vorher[i] && c.acc >= -5, wo + ' versetzt oder hart gebremst');
      const vor = reihe[i - 1];
      if (vor) assert(vor.s - c.s > (vor.len + c.len) / 2 + 1, wo + ' zu eng in der Kolonne');
    });
  }
  if (halt === null) {
    for (let s = los; s < b.s1 + 32; s += v * dt) {
      bild(s, x, v);
      assert(reihe[0].speed > 0.2, wo + ' bei der Vorbeifahrt stehen geblieben');
    }
    return;
  }
  for (let s = los; s < los + 30; s += v * dt) bild(s, x, v);
  for (let rest = bremszeit; rest > 0; rest -= dt) bild(ziel - 1.25 * rest ** 2, x, 2.5 * rest);
  // Knapp zu weit gerollt: erst stehen bleiben, dann zur Lücke zurückkriechen.
  if (vorbei) {
    for (let i = 0; i < 8 * hz; i++) bild(ziel, x, 0);
    for (let s = ziel; s > halt; s -= dt) bild(s, x, -1);
  }
  for (let i = 0; i < hz / 2; i++) bild(halt, x, 0);
  arrival.held = { sec, s: halt + 0.3 };
  const f = parkfahrt(b, halt, x);
  for (const [weg, dauer] of [[f.rein, f.ein], [f.raus, f.aus]]) {
    for (let i = 1; i <= Math.ceil(dauer * hz); i++) {
      const q = weg(Math.min(i * dt, dauer));
      bild(q.u, q.x, q.v, q.yaw);
    }
  }
  arrival.held = null;
  const ab = P.s;
  for (let i = 1; i <= 10 * hz; i++) bild(ab + 4 * i * dt, 9, 4);
  assert(reihe[0].s > b.s1, wo + ' fährt nach dem Ausparken nicht weiter');
}

for (const kind of ['kombi', 'lkw']) for (const [hz, regen] of [[15, 0], [60, 1]]) {
  fahrt(kind, 25, hz, regen, (b.s0 + b.s1) / 2, 9);
  fahrt(kind, 30, hz, regen, b.s0, 8.45);
  fahrt(kind, 15, hz, regen, b.s1, 9.9);
  fahrt(kind, 25, hz, regen, b.s1, 9, 0.5);
  for (const kmh of [5, 15, 50]) fahrt(kind, kmh, hz, regen, null, 9);
}
console.log('Einparken, Ausparken und Vorbeifahren mit Kolonne in Hanau, ' + bilder + ' Bilder');
