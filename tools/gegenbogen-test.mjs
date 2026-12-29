// Hanau (#541). Fahrzeug und Gegenspur sind im Bogen gegeneinander gedreht. Die beiden
// Anfahrten und die knappe Vorbeifahrt sind am Schnitt der Modellflächen überprüft.
//   node tools/gegenbogen-test.mjs
import assert from 'node:assert/strict';
import { OBB } from 'three/addons/math/OBB.js';
import { THREE, G } from './lib/xxlwelt.mjs';
import { Trip } from '../src/game/trip.js';
import { Player } from '../src/game/player.js';
import { ABSPANN_STOP, gegenRempler } from '../src/game/game.js';
import { hashString, mulberry32 } from '../src/util.js';
import { zufallKeim } from '../src/zufall.js';
import { Gegenverkehr } from '../src/world/xxl/gegenverkehr.js';
import { bogenKontakt } from '../src/world/xxl/gegenbogen.js';
import { limitsFor, squareOf } from '../src/world/xxl/plan.js';
import { autoTarget } from '../src/world/xxl/world.js';
import { CAR_TYPES } from '../src/models/vehicles.js';

function ort(name) {
  zufallKeim(5);
  const t = new Trip({ rng: mulberry32(21) });
  const ziel = G.places.find((p) => p.key === name).i;
  t.setTarget(ziel);
  for (let s = t.s; s < 4e6; s += 20) {
    if (t.section.place === ziel && t.section.kind === 'stadt' && !t.section.start) {
      return { t, q: squareOf(t.section) };
    }
    t.update(s, autoTarget(t, null));
  }
  assert.fail('Kein Platz in ' + name);
}

// Für die nachgestellten Begegnungen immer dieselben Wagen und Fahrer. Die Geradeausfahrten
// unten ziehen ihren Gegenverkehr aus der regulären, bei der Rüttel-Probe verschobenen Folge.
function start({ t, q }, ab, x, kmh, keim, fest) {
  zufallKeim(keim);
  const p = new Player();
  p.reset({});
  p.configure({ laneAssist: 'aus', curveAssist: 'aus', cruise: !!kmh });
  p.s = p.sFar = q.s - ab;
  p.x = x;
  p.speed = kmh / 3.6;
  p.cruiseSet = kmh ? p.speed : null;
  p.lawful = false;
  t.update(p.s, p.x, p.speed);
  const rnd = fest ? mulberry32(hashString('gegenverkehr') ^ keim) : undefined;
  const make = (k) => ({ group: new THREE.Group(), length: CAR_TYPES[k].L, width: 2 * CAR_TYPES[k].half + 0.12 });
  const g = new Gegenverkehr(null, { make, rnd });
  const lim = {}, sh = t.shears();
  function schritt(dt, steer, abspann = false) {
    limitsFor(t, lim, null);
    p.setLimits(lim);
    p.update(dt, abspann ? ABSPANN_STOP : { steer, brake: 0, throttle: 0 }, { wet: 0, reverse: !abspann });
    t.update(p.s, p.x, p.speed);
    return g.update(dt, t, p, sh);
  }
  return { g, p, schritt };
}

function kasten(p, winkel) {
  const drehung = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationY(winkel));
  return new OBB(new THREE.Vector3(p.x, 0, p.s), new THREE.Vector3(p.w / 2, 1, p.len / 2), drehung);
}
const schneidet = (p, c) => kasten(p, p.yaw).intersectsOBB(kasten(c, Math.atan(c.m)));

// Bei vollständig überdeckten Flächen kann der äußere Rand des längeren Wagens
// ringsum außerhalb des Tesla liegen.
for (const [kind, typ] of Object.entries(CAR_TYPES)) {
  const c = { kind, w: 2 * typ.half + 0.12, len: typ.L, m: 0.01 };
  assert(bogenKontakt(new Player(), c, 0, 0), 'Vollständige Überdeckung fehlt bei ' + kind);
}

const hanau = ort('Hanau');
function lenken(ab, keim, hz, kontakt) {
  const { g, p, schritt } = start(hanau, ab, 9, 50, keim, true);
  let ecke = false;
  for (let i = 0; i < 45 * hz && p.s < hanau.q.s + 50; i++) {
    const ev = schritt(1 / hz, p.s > hanau.q.s - 14 ? -1 : 0);
    for (const c of g.cars) {
      if (Math.abs(c.s - p.s) > 8 || !schneidet(p, c)) continue;
      ecke = true;
      if (!ev.length) continue;
      assert(kontakt, 'Nur die rechteckigen Ecken berühren sich');
      assert.equal(c.kind, 'kompakt');
      assert(c.m && p.yaw && ev.length === 1);
      assert(p.collide(ev[0]));
      assert.equal(ev[0].zone, 'left');
      assert(!schneidet(p, c), 'Nach dem Rempler stecken die Wagen ineinander');
      return;
    }
    assert(!ev.length, 'Rempler ohne Überdeckung');
  }
  assert(ecke, 'Die Begegnung blieb aus');
  assert(!kontakt, 'Kein Rempler bei ' + ab + ' m Anfahrt mit ' + hz + ' Hz');
}
for (const hz of [20, 30, 60, 120]) {
  lenken(298, 1, hz, true);
  lenken(226, 2, hz, true);
  lenken(228, 2, hz, false);
}

// Die gerundeten Wagen berühren sich hier erst, wenn ihre Rechtecke sich schon zwei
// Schritte in Längsrichtung überdecken. Auch ohne Wertung muss das Tempo in D auf null.
function ohneSchaden(ende) {
  const { g, p, schritt } = start(hanau, 221, 9, 40, 17, true);
  const spiel = { onCrash: (e) => assert.equal(p.collide(e), false) };
  for (let i = 0; i < 30 * 60; i++) {
    const ab = p.s - hanau.q.s;
    const abspann = ende && ab > 20.3;
    if (!ende && ab > 18 && !p.cooldown) p.cooldown = 1.6;
    const ev = schritt(1 / 60, ab > -3 ? -1 : 0, abspann);
    if (!ev.length) continue;
    assert(abspann || p.cooldown > 0);
    assert(ev[0].car.speed < 0 && !ev[0].headOn);
    gegenRempler(spiel, p, ev, !abspann);
    assert.equal(ev[0].zone, 'front');
    assert.equal(p.gear, 'D');
    assert.equal(p.speed, 0, ende ? 'Tempo im Abspann' : 'Tempo in der Schonfrist');
    assert.equal(p.hits, 0);
    assert(!schneidet(p, g.cars[0]));
    return;
  }
  assert.fail('Kein Zusammenstoß ohne Wertung');
}
ohneSchaden(false);
ohneSchaden(true);

// Am äußeren Rand der Gegenspur ragt das Heck der langen Wagen in den stehenden
// Tesla. Warten, bis der Spieler Platz macht, dann muss der Entgegenkommende weiter.
function warten(stadt, seite, x, keim, art) {
  const { g, p, schritt } = start(stadt, seite * (stadt.q.r + 28.5), x, 0, keim, true);
  const s = p.s;
  let halt = 0;
  for (let i = 0; i < 75 * 30; i++) {
    if (halt === 30) p.x = 9;
    const ev = schritt(1 / 30, 0);
    const c = g.cars[0];
    assert.equal(c.kind, art);
    assert.equal(p.s, s);
    assert.equal(ev.length, 0, 'Schaden im Stand durch ' + art);
    if (Math.abs(c.s - s) < 9) assert(!schneidet(p, c), 'Das Heck ragt in den Tesla');
    if (c.speed === 0 && halt < 30) halt++;
    if (c.s < s - 10) {
      assert.equal(halt, 30);
      return;
    }
  }
  assert.fail(art + ' fährt nicht weiter');
}
for (const stadt of [hanau, ort('Anaheim')]) for (const seite of [1, -1]) {
  warten(stadt, seite, 7.99, 5, 'wohnmobil');
  warten(stadt, seite, 7.84, 18, 'transporter');
}

for (const name of ['Hanau', 'Aachen', 'Amsterdam']) {
  const stadt = ort(name);
  let nah = 0;
  for (let keim = 1; keim <= 12; keim++) for (const kmh of [40, 50, 60]) {
    const { p, g, schritt } = start(stadt, kmh === 40 ? 215 : 298, 9, kmh, keim, false);
    for (let i = 0; i < 45 * 30 && p.s < stadt.q.s + 67; i++) {
      assert.equal(schritt(1 / 30, 0).length, 0, 'Rempler bei Geradeausfahrt in ' + name);
      if (g.cars.some((c) => c.m && Math.abs(c.s - p.s) < 6)) nah++;
    }
    assert(p.s >= stadt.q.s + 67, 'Geradeausfahrt abgebrochen');
  }
  assert(nah > 0, 'Kein Gegenverkehr im Bogen in ' + name);
}
console.log('Gegenverkehr am Brunnenplatz, Rempler, Vorbeifahrt, Halt und Weiterfahrt in Ordnung');
