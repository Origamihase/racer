// Beim Ausscheren zählt der schräg stehende Spieler auch neben einem Wagen,
// der stur auf seiner Spur bleibt (#541). Echter Tempomat, Lenkung und Verkehr.
import assert from 'node:assert/strict';
import { buehne, LANE, KMH } from './lib/verkehrslabor.mjs';
import { Baustelle } from '../src/game/baustelle.js';
import { Player } from '../src/game/player.js';
import { J, PROFILES, Trip } from '../src/game/trip.js';
import { mulberry32 } from '../src/util.js';
import { vorDemBrunnen } from './lib/brunnenhalt.mjs';
import { UnsereStrasse } from '../src/world/xxl/mitverkehr.js';
import { buchtOf, limitsFor } from '../src/world/xxl/plan.js';
import { parkfahrt } from '../src/world/xxl/parkfahrt.js';
import { CAR_TYPES } from '../src/models/autotypen.js';
import { form, L } from '../src/models/teslaForm.js';

// Gegenrechnung aus der gezeichneten Lage des Nachbarn. In der Baustelle kommt
// zur Spur die Verschwenkung hinzu, auch wenn der Lkw gar nicht die Spur wechselt.
// Auf jeder der vier Wagenachsen die halben projizierten Längen abziehen.
function luft(p, c) {
  const { position, rotation } = c.v.group;
  const dx = position.x - p.x, ds = c.s - p.s;
  const yaw = -rotation.y;
  let frei = -Infinity;
  for (const winkel of [p.yaw, yaw]) {
    for (const a of [winkel, winkel + Math.PI / 2]) {
      const radius = (o, g) => (Math.abs(Math.cos(a - g)) * o.w + Math.abs(Math.sin(a - g)) * o.len) / 2;
      const d = dx * Math.cos(a) - ds * Math.sin(a);
      frei = Math.max(frei, Math.abs(d) - radius(p, p.yaw) - radius(c, yaw));
    }
  }
  return frei;
}

// Ein Punkt auf der geraden Flanke 1,25 m vor dem Heck des Transporters
// liegt beim Streifer in Mini Adams vorderem Kotflügel, auch ohne Spiegel.
function streifer(p, e) {
  const x = e.dx - Math.sign(e.dx) * CAR_TYPES.transporter.half;
  const s = e.ds - CAR_TYPES.transporter.L / 2 + 1.25;
  const u = L / 2 - s * Math.cos(p.yaw) - x * Math.sin(p.yaw);
  const quer = x * Math.cos(p.yaw) - s * Math.sin(p.yaw);
  assert.ok(u > 0 && u < L / 2 && form(u, quer, 0.55) < -0.01, 'Streifer ohne Berührung an der Flanke');
}

function fahrer(tempo, spur, s) {
  const p = new Player();
  p.reset({});
  p.configure({ laneAssist: 'aus', curveAssist: 'aus', cruise: true });
  p.s = p.sFar = s;
  p.x = LANE(spur);
  p.speed = p.cruiseSet = tempo * KMH;
  return p;
}

function fahrt(kind, hz, tempo, davor, hin, zurueck, rechts, zaehlt) {
  const p = fahrer(tempo, rechts ? 2 : 3, 1000);
  const b = buehne({ spieler: p, keim: 4 });
  const c = b.auto(p.s + 40, rechts ? 3 : 2, davor, { kind, bleibt: true });
  let gerade;
  for (let i = 1; i <= 8 * hz; i++) {
    const d = c.s - p.s;
    if (d < -10) break;
    const steer = (rechts ? 1 : -1) * (d <= zurueck ? -1 : d <= hin ? 1 : 0);
    p.update(1 / hz, { steer, throttle: 0, brake: 0 });
    const e = b.tr.update(1 / hz, i / hz, p, b.env).find(ev => ev.type === 'crash');
    assert.equal(c.gier, 0);
    if (gerade === undefined && Math.abs(c.s - p.s) < (p.len + c.len) / 2 - 0.05
        && Math.abs(c.x - p.x) < (p.w + c.w) / 2 - 0.08) gerade = luft(p, c);
    if (e) {
      if (kind === 'transporter') streifer(p, e);
      assert.equal(p.collide(e, zaehlt), zaehlt);
      assert.ok(luft(p, c) > 0.04, 'Die Wagen stecken nach dem Stoß noch ineinander');
      return { gerade, zone: e.zone };
    }
  }
  assert.ok(c.s - p.s < -10, 'Das Überholen ist noch nicht abgeschlossen');
  return { gerade };
}

for (const rechts of [false, true]) for (const zaehlt of [false, true]) {
  const lage = [rechts ? 'rechts' : 'links', zaehlt ? 'mit' : 'ohne', 'Wertung'].join(' ');
  for (const [art, hz, v, davor, hin, zurueck, frei] of [
    ['kompakt', 20, 60, 30, 0.5, -3, 0.14],
    ['kompakt', 20, 140, 80, 5.25, -Infinity, 0.02],
    ['suv', 60, 60, 30, 14.5, -Infinity, 0.38],
  ]) {
    const r = fahrt(art, hz, v, davor, hin, zurueck, rechts, zaehlt);
    assert.ok(r.gerade > frei, art + ' ' + v + ' erreicht die enge Stelle nicht mehr, Abstand ' + r.gerade);
    assert.ok(!r.zone, art + ' ' + lage + ' meldet Schaden bei freier Fahrt');
  }
  // Umgekehrt übersehen die Straßenachsen den echten seitlichen Streifer.
  const r = fahrt('transporter', 60, 50, 30, 5.5, 19 / 6, rechts, zaehlt);
  assert.equal(r.gerade, undefined, 'Streifer auch ohne Lenkwinkel erfasst');
  assert.equal(r.zone, rechts ? 'right' : 'left', 'Transporter ' + lage);
}

// Beide ziehen nach rechts oder beide nach links. Je nach Vorsprung ist der
// Lkw schon aus dem Weg oder Mini Adam erwischt noch die Flanke.
function gemeinsam(hz, seite, zaehlt, davor, tempo, ab, trifft) {
  const p = fahrer(tempo, 2 - seite, 1000);
  const b = buehne({ spieler: p, keim: 4 });
  const c = b.auto(p.s + davor, 2, 85, { kind: 'lkw', bleibt: true });
  b.wechsle(c, 2 + seite, { blinken: 1, dauer: 4.75 });
  const lage = `Lkw ${davor} m vor Adam, ${tempo} km/h, ${hz} Bilder/s, Seite ${seite}`;
  let eng = Infinity;
  let treffer = 0;
  for (let i = 1; i <= 5 * hz; i++) {
    const t = i / hz;
    const steer = t <= ab ? 0 : t <= ab + 0.55 ? seite : t <= ab + 1.1 ? -seite : 0;
    p.update(1 / hz, { steer, throttle: 0, brake: 0 });
    const ev = b.tr.update(1 / hz, t, p, b.env);
    const abstand = luft(p, c);
    eng = Math.min(eng, abstand);
    for (const e of ev) if (e.type === 'crash') {
      assert.ok(trifft && abstand < -0.07, lage + ': falscher Treffer bei ' + abstand);
      assert.equal(p.collide(e, zaehlt), zaehlt, lage);
      assert.equal(e.zone, seite > 0 ? 'right' : 'left', lage);
      assert.ok(luft(p, c) > 0.04, lage + ': nach dem Stoß noch im Lkw');
      treffer++;
    }
    if (p.s > c.s + (p.len + c.len) / 2 + 1) break;
  }
  assert.ok(p.s > c.s + (p.len + c.len) / 2, lage + ': nicht vorbei');
  assert.equal(treffer, Number(trifft), lage);
  assert.equal(p.hits, Number(zaehlt && trifft), lage);
  if (!trifft && davor === 21) assert.ok(eng > -0.08 && eng < -0.07, lage + ': Abstand ' + eng);
  if (davor === 25) assert.ok(eng > 0.25 && eng < 0.4, lage + ': Abstand ' + eng);
}

// Der Lkw bleibt bei 80 auf seiner Spur. Sein Heck folgt der Gasse später
// als seine Mitte. Wer rechtzeitig mitlenkt, darf dafür keinen Schaden bekommen.
function baustelle(hz, rechts, rechtzeitig) {
  const start = rechts ? 1220 : 1450;
  const p = fahrer(80, 2, start);
  const grenzen = { ...p.limits };
  const b = buehne({ spieler: p, keim: 4 });
  const c = b.auto(start + 10, rechts ? 3 : 2, 80, { kind: 'lkw', bleibt: true });
  const bau = new Baustelle({ player: p, traffic: b.tr });
  b.tr.work = { s0: 1000 };
  bau.zone = { s0: 1000, work: b.tr.work, entered: true };
  bau.touch = () => assert.fail('Berührung mit einer Bake');
  const lage = `Baustelle ab ${start}, ${hz} Bilder/s`;
  let eng = Infinity, treffer = 0;
  // Im zweiten Fall eine Spur zu spät gegenlenken und nach dem Streifer weiterfahren.
  const ab = rechtzeitig ? 2.3 : 2.65;
  const ausschlag = rechtzeitig ? 0.75 : 0.5;
  for (let i = 1; i <= 7 * hz; i++) {
    const t = i / hz;
    p.setLimits(grenzen);
    bau.update();
    const steer = t > ab && t <= ab + 0.7 ? (rechts ? -ausschlag : ausschlag) : 0;
    p.update(1 / hz, { steer, throttle: 0, brake: 0 });
    assert.ok(!p.events.some(o => o.type === 'rail'), lage + ': Berührung am Rand');
    const ev = b.tr.update(1 / hz, t, p, b.env);
    const abstand = luft(p, c);
    eng = Math.min(eng, abstand);
    for (const e of ev) if (e.type === 'crash') {
      assert.ok(!rechtzeitig && abstand < -0.08, lage + ': falscher Treffer bei ' + abstand);
      assert.ok(p.collide(e), lage);
      assert.equal(e.zone, rechts ? 'right' : 'left', lage);
      assert.ok(luft(p, c) > 0.04, lage + ': nach dem Stoß noch im Lkw');
      treffer++;
    }
    if (p.s > start + 150) break;
  }
  assert.ok(p.s > start + 150, lage + ': Verschwenkung nicht durchfahren');
  assert.equal(treffer, Number(!rechtzeitig), lage);
  assert.equal(p.hits, treffer, lage);
  if (rechtzeitig) assert.ok(eng > 0.2 && eng < 0.3, lage + ': Abstand ' + eng);
}

for (const hz of [20, 30, 60]) for (const seite of [1, -1]) {
  for (const zaehlt of [true, false]) {
    gemeinsam(hz, seite, zaehlt, 25, 150, 1.4, false);
    gemeinsam(hz, seite, zaehlt, 32, 150, 1.4, true);
    // Bei 20 Bildern/s bleiben die 7,7 cm gerade noch in der Toleranz.
    gemeinsam(hz, seite, zaehlt, 21, 120, 1.8, hz !== 20);
  }
  for (const rechtzeitig of [true, false]) baustelle(hz, seite > 0, rechtzeitig);
}

// Nach der Durchsage rückt der Transporter nach rechts und steht noch ein
// wenig schräg, als Mini Adam wieder einschert. 0,2 s früher streift er ihn.
function landstrasse(hz, trifft, zaehlt) {
  const sec = { kind: 'land', profile: 'land', s0: 0, s1: 3500 };
  const trip = {
    s: 1000, cur: { sections: [sec], at: () => sec }, profile: () => ({ ...PROFILES.land, kind: 'land', sec }),
    visible: () => true, locate: (_, s, x) => ({ frame: 1, x, slope: 0 }),
  };
  const p = fahrer(100, 4, trip.s);
  p.x = J.L0;
  p.setLimits(limitsFor(trip, {}));
  const b = buehne({ spieler: p, keim: 4 });
  const tr = b.tr;
  tr.strasse = new UnsereStrasse({ trip, shear: new Map([[1, { a: 0, b: 0 }]]) });
  tr.passive = true;
  const c = b.auto(p.s + 23, 4, 80, { kind: 'transporter', bleibt: true });
  c.x = J.L0;
  tr.hinaus(c);
  const lage = 'Nach dem Megafon bei ' + hz + ' Bildern/s, Treffer ' + trifft;
  const ab = (trifft ? 1.6 : 1.8) * hz;
  let eng = Infinity, treffer = 0;
  for (let i = 1; i <= 7 * hz; i++) {
    const steer = i <= ab ? 0 : i <= ab + hz ? -1 : i <= ab + 2 * hz ? 1 : 0;
    p.update(1 / hz, { steer, throttle: 0, brake: 0 });
    if (i === 1) assert.equal(tr.megafon(p), 1, lage);
    const ev = tr.update(1 / hz, i / hz, p, b.env);
    const abstand = luft(p, c);
    eng = Math.min(eng, abstand);
    for (const e of ev) if (e.type === 'crash') {
      assert.ok(trifft && abstand < -0.08 && c.gier, lage + ': Abstand ' + abstand);
      assert.equal(p.collide(e, zaehlt), zaehlt, lage);
      assert.equal(e.zone, 'right', lage);
      assert.ok(luft(p, c) > 0.04, lage + ': nach dem Stoß noch im Transporter');
      treffer++;
    }
    if (p.s > c.s + 7) break;
  }
  assert.ok(p.s > c.s + 7, lage + ': nicht vorbei');
  assert.equal(treffer, Number(trifft), lage);
  assert.equal(p.hits, Number(zaehlt && trifft), lage);
  if (!trifft) assert.ok(eng > 0.1 && eng < 0.3, lage + ': Abstand ' + eng);
}

for (const hz of [20, 30, 60]) for (const zaehlt of [true, false]) {
  landstrasse(hz, false, zaehlt);
  landstrasse(hz, true, zaehlt);
}

// Am Ziel und auf der Ausparkbahn einen leicht schräg stehenden Transporter
// vor den Wagen setzen. Beim Kontakt die geführte Fahrt verlassen und bremsen.
// Zwei Sekunden nachprüfen, also länger als die Schonfrist nach dem Treffer.
function amZiel(hz, raus) {
  const trip = new Trip({ rng: mulberry32(44) });
  const sec = vorDemBrunnen(trip);
  const bucht = buchtOf(sec);
  const halt = (bucht.s0 + bucht.s1) / 2;
  const f = parkfahrt(bucht, halt, J.L0);
  const p = fahrer(10, 4, raus ? f.raus(0).u : sec.spotS - 25);
  p.x = raus ? f.raus(0).x : J.L0;
  trip.update(p.s, p.x, p.speed);
  const shear = new Map();
  trip.shearsInto(shear);
  const b = buehne({ spieler: p, keim: 4 });
  const tr = b.tr;
  const arrival = { held: raus ? { sec, s: halt } : null };
  tr.strasse = new UnsereStrasse({ trip, shear, arrival, towns: { items: new Map() } });
  tr.passive = true;
  const c = b.auto(p.s + (raus ? 10 : 7), 4, 0, { kind: 'transporter', bleibt: true, wunsch: 80 });
  c.x = J.L0;
  tr.hinaus(c);
  c.halt = true;
  c.gier = -0.04;
  const lage = (raus ? 'Ausparken' : 'Zielort') + ' Hanau bei ' + hz + ' Bildern/s';
  let treffer = 0;
  for (let i = 1; i <= 5 * hz; i++) {
    if (raus && !treffer) {
      const q = f.raus(i / hz);
      p.s = q.u;
      p.x = q.x;
      p.yaw = p.yaw1 = q.yaw;
      p.speed = q.v;
    } else {
      p.setLimits(limitsFor(trip, {}));
      p.update(1 / hz, { steer: i <= hz / 2 ? 0.25 : 0, throttle: 0, brake: treffer ? 1 : 0 });
    }
    trip.update(p.s, p.x, p.speed);
    for (const e of tr.update(1 / hz, i / hz, p, b.env)) if (e.type === 'crash') {
      assert.ok(c.weg && c.gier && p.yaw && c.speed === 0 && luft(p, c) < 0, lage);
      assert.ok(p.collide(e), lage);
      assert.equal(e.zone, 'front', lage);
      assert.ok(luft(p, c) > 0.04, lage);
      treffer++;
    }
  }
  assert.equal(treffer, 1, lage);
  assert.equal(p.hits, 1, lage);
  assert.equal(p.cooldown, 0, lage);
}
for (const hz of [20, 30, 60]) for (const raus of [false, true]) amZiel(hz, raus);
console.log('Überholen, Baustelle, Megafon, Zielort und Ausparken geprüft');
