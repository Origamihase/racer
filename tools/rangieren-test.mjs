// #541. Wer von der Autobahn mit in den Ort fährt, darf beim Vorziehen nicht den Rückweg
// in die Parklücke zustellen. Im Cockpit bleiben alle drei Wagen hinter Mini Adam sichtbar.
// Mit der echten Fahrt in die Bucht und hinaus, ohne den Verkehr am Szenenwechsel abzuräumen.
import assert from 'node:assert/strict';
import { Matrix3, Matrix4, Vector3 } from 'three';
import { OBB } from 'three/addons/math/OBB.js';
import { abschnitt, city, neben } from './lib/parkluecke.mjs';
import { amBrunnen } from './lib/brunnenhalt.mjs';
import { aktion, ausfuehren } from '../src/game/aktion.js';
import { townPlan } from '../src/world/xxl/towns.js';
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

// Unabhängig von der Rechnung im Verkehr beide Wagen als gedrehte Kästen vergleichen.
const kasten = (p, yaw) => new OBB(new Vector3(p.x, 0, p.s), new Vector3(p.w / 2, 1, p.len / 2),
  new Matrix3().setFromMatrix4(new Matrix4().makeRotationY(yaw)));
const getrennt = (p, c) => !kasten(p, p.yaw).intersectsOBB(kasten(c, c.gier));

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
    P.yaw = yaw;
    P.speed = Math.abs(tempo);
    P.v = tempo;
    const vorher = reihe.map((c) => c.s);
    t += dt;
    bilder++;
    const ev = tr.update(dt, t, P, env);
    assert(!ev.some((e) => e.type === 'crash'), wo + ' Rempler bei ' + t);
    assert(getrennt(P, reihe[0]), wo + ' Karosserien überdecken sich bei ' + t);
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
  assert(!tr.parkwegVersperrt(P, b), wo + ' zu Unrecht gesperrt');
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

// Nach einer manuellen Korrektur kann jemand schon im Rückweg stehen, bevor die KI Platz lassen kann.
// Mit zwei verschiedenen Breiten, an beiden Enden der Lücke und mit erst noch bremsendem Hintermann.
const chicago = places[findPlace('Chicago')];
const start = abschnitt(chicago, true);
const luecke = buchtOf(start);
const plan = townPlan(city, start);
for (const kind of ['kombi', 'lkw']) {
  const { g, log, step } = neben(start, plan, luecke.s1, 9);
  const { tr, P, auto } = buehne();
  g.traffic = tr;
  g.akku.stopOffer = () => true;
  // Einmal die Ankündigung und einmal die nachfolgende Einparkhilfe in der Warteschlange.
  if (kind === 'lkw') g.markt.gesprochen.add(start);
  let ansage;
  g.studio = { hinweis: (text, optionen) => (ansage = optionen) };
  const p = Object.assign(g.player, { len: P.len, w: P.w });
  const c = auto(p.s - 30, 4, 0, { kind, wunsch: 85 });
  const abstand = (d) => { c.s = p.s - (p.len + c.len) / 2 - d; };
  c.x = 9;
  abstand(5);
  step(2);
  assert.equal(aktion(g), 'einparken', 'Auf der Autobahn zählt er nicht');
  assert(ansage.wortlaut());
  tr.hinaus(c);
  assert.equal(ansage.wortlaut(), null, 'Die wartende Ansage passt nicht mehr');
  ausfuehren(g, { aktion: 'einparken' });
  assert(!g.markt.run, 'Auch zwischen Anzeige und Tastendruck nachsehen');
  step(1);
  assert.equal(aktion(g), '');
  assert(g.markt.nebenLuecke && !g.markt.bereit && !g.markt.anlass());
  assert.equal(log.toast.filter((h) => h.text === 'Zu wenig Platz zum Einparken.').length, 1);
  assert.equal(log.toast.at(-1).key, 'marktkauf');
  assert(!g.save.kannEinparken && !g.markt.done.has(start));
  abstand(9.5);
  c.speed = 6;
  step(0.1);
  assert(!g.markt.bereit, 'Der Bremsweg reicht bis in den Bogen');
  c.speed = 0;
  step(0.1);
  assert.equal(aktion(g), 'einparken');
  assert.notEqual(log.toast.at(-1).kind, 'bad');
  assert.equal(log.toast.at(-1).key, 'marktkauf');
  p.s = luecke.s0;
  abstand(5);
  step(0.1);
  assert.equal(aktion(g), 'einparken', 'Am Anfang derselben Lücke ist genug Platz');
  assert(g.markt.press()?.besuch && g.save.kannEinparken, 'Restaurantbesuch nach Freigabe');
}
console.log('Chicago: Rückweg, Taste und wartende Ansagen mit Kombi und Lkw in Ordnung');

// Der Lkw steht nach dem Ausweichen für das Megafon leicht schräg vor
// der Lücke. Die hintere Ecke braucht beim Vorziehen ebenfalls 50 cm Luft.
for (const gier of [-0.02082, 0, 0.02082]) for (const luft of [0.51, 0.54]) {
  const s = luecke.s0, x = 8.45;
  const { g, step } = neben(start, plan, s, x);
  const { tr, P, auto } = buehne({ keim: 42 });
  g.traffic = tr;
  const p = Object.assign(g.player, { len: P.len, w: P.w });
  const f = parkfahrt(luecke, s, x);
  const c = auto(s + 30, 4, 0, { kind: 'lkw', wunsch: 85 });
  c.s = f.rein(f.vor).u + (p.len + c.len) / 2 + luft;
  c.x = 9.05433;
  tr.hinaus(c);
  c.gier = gier;
  step(0.2);
  const frei = !gier || luft === 0.54;
  assert.equal(aktion(g) === 'einparken', frei, 'Parkangebot bei Winkel ' + gier + ' und Abstand ' + luft);
  ausfuehren(g, { aktion: 'einparken' });
  assert.equal(!!g.markt.run?.besuch, frei, 'Restaurantbesuch bei Winkel ' + gier + ' und Abstand ' + luft);
}

// In Chicago reichten zwei Meter zum Anhalten hinter dem Lkw, aber nicht zum
// automatischen Vorziehen. Auch ein eben anfahrender Vordermann kann sofort
// wieder stehen. Die Grenze an der wirklichen Pose beim Einlegen von R prüfen.
for (const kind of ['kombi', 'lkw']) for (const [s, x] of [
  [luecke.s0, 9], [(luecke.s0 + luecke.s1) / 2, 9], [luecke.s1, 8.45], [luecke.s1, 9.9],
]) {
  const { g, log, step } = neben(start, plan, s, x);
  const { tr, P, auto } = buehne();
  g.traffic = tr;
  g.akku.stopOffer = () => true;
  const p = Object.assign(g.player, { len: P.len, w: P.w });
  const c = auto(s + 30, 4, 0, { kind, wunsch: 85 });
  c.x = 9;
  c.s = s + (p.len + c.len) / 2 + 2;
  step(0.1);
  assert.equal(aktion(g), 'einparken', 'Auf der Autobahn zählt der Vordermann nicht');
  tr.hinaus(c);
  ausfuehren(g, { aktion: 'einparken' });
  assert(!g.markt.run, 'Vordermann beim Tastendruck übersehen');
  step(0.2);
  assert.equal(aktion(g), '', 'Auch keinen Ladestopp bestellen');
  assert(!g.markt.anlass() && !g.markt.done.has(start));
  assert.equal(log.toast.at(-1).text, 'Zu wenig Platz zum Einparken.');
  const f = parkfahrt(luecke, s, x);
  const frei = f.rein(f.vor).u + (p.len + c.len) / 2 + 0.5;
  c.s = frei - 0.01;
  c.speed = 40 / 3.6;
  step(0.1);
  assert(!g.markt.bereit, 'Das Tempo des Vordermanns garantiert keinen freien Weg');
  c.s = frei + 0.01;
  c.speed = 0;
  step(0.1);
  assert.equal(aktion(g), 'einparken');
  assert(!g.markt.run, 'Der frühe Tastendruck darf den Besuch nicht nachträglich starten');
  ausfuehren(g, { aktion: 'einparken' });
  assert(g.markt.run?.besuch, 'Restaurant nach Freigabe nicht mehr erreichbar');
}


// Der Lkw muss vor der Lücke halten. Folgt er beim Vorziehen kurz dem Tempo des Tesla,
// rollt er einen halben Meter zu weit. Erst sechs Sekunden später kommt es zum Rempler.
{
  const { trip, sec } = amBrunnen();
  const b = buchtOf(sec);
  const { tr, P, auto, env } = buehne({ keim: 1556 });
  P.s = b.s1 - 2;
  P.x = 9.85;
  const shear = new Map();
  trip.shearsInto(shear);
  const arrival = { held: { sec, s: P.s + 0.3 } };
  tr.strasse = new UnsereStrasse({ trip, shear, arrival, towns: { items: new Map() } });
  const c = auto(P.s - 30, 4, 35, { kind: 'lkw', wunsch: 55 });
  c.s = P.s - (P.len + c.len) / 2 - 19.6;
  c.x = tr.wegSpur(c.s);
  tr.hinaus(c);
  assert(!tr.parkwegVersperrt(P, b), 'Mit gleichmäßigem Bremsen reicht der Platz');
  const f = parkfahrt(b, P.s, P.x);
  for (let i = 1; i <= Math.ceil(f.ein * 20); i++) {
    const t = i / 20;
    const q = f.rein(Math.min(t, f.ein));
    Object.assign(P, { s: q.u, x: q.x, yaw: q.yaw, v: q.v, speed: Math.abs(q.v) });
    const ev = tr.update(0.05, t, P, env);
    assert(!ev.some((e) => e.type === 'crash'), 'Lkw ist beim Vorziehen mitgerollt');
    assert(tr.cars.includes(c) && getrennt(P, c));
  }
}

// Ein Lkw rückt nach dem Megafon während des Bremsens zur Seite. Im letzten Bogen
// ist das Heck des Tesla schon an ihm vorbei. Die ungedrehten Kästen schneiden sich noch.
for (const hinein of [false, true]) {
  const { trip, sec } = amBrunnen();
  const b = buchtOf(sec);
  const { tr, P, auto, env } = buehne({ keim: 42 });
  const shear = new Map();
  trip.shearsInto(shear);
  P.s = b.s1 - 0.01;
  P.x = 8.45;
  const arrival = { held: { sec, s: P.s + 0.3 } };
  tr.strasse = new UnsereStrasse({ trip, shear, arrival, towns: { items: new Map() } });
  const c = auto(P.s - 54.55, 4, 60, { kind: 'lkw', wunsch: 85 });
  c.x = tr.wegSpur(c.s);
  tr.hinaus(c);
  c.platzBis = 10;
  assert(!tr.parkwegVersperrt(P, b));
  const f = parkfahrt(b, P.s, P.x);
  let knapp = false;
  for (let i = 0; i <= Math.ceil(f.ein * 60); i++) {
    const q = f.rein(Math.min(i / 60, f.ein));
    Object.assign(P, { s: q.u, x: q.x, yaw: q.yaw, speed: Math.abs(q.v), v: q.v });
    const neben = P.s - c.s < (P.len + c.len) / 2 - 0.05 && P.x - c.x < (P.w + c.w) / 2 - 0.08;
    if (neben) {
      knapp = true;
      assert.equal(c.speed, 0);
      // Gegenprobe am selben Ort: die Lkw-Front in den Weg drehen.
      if (hinein) c.gier = 0.06;
    }
    const rempler = tr.update(1 / 60, i / 60, P, env).some((e) => e.type === 'crash');
    const kontakt = !getrennt(P, c);
    assert.equal(kontakt, hinein && neben, 'Die gedrehten Karosserien treffen sich nur in der Gegenprobe');
    assert.equal(rempler, kontakt, 'Der Rempler beim Einparken muss zur Stellung des Lkw passen');
    if (kontakt) break;
  }
  assert(knapp, 'Die ungedrehten Kästen müssen sich in der Gegenprobe überdecken');

  if (hinein) continue;
  // Grenzlagen, in denen jeweils nur eine der vier Seitenrichtungen die Wagen trennt.
  // Die achsenparallelen Kästen überlappen sich in allen 36 Fällen.
  for (const dx of [-1.7, 1.7]) for (const ueberstand of [0.06, 0.65]) {
    c.x = P.x + dx;
    c.s = P.s - (P.len + c.len) / 2 + ueberstand;
    for (const yaw of [-0.45, 0, 0.08]) for (const gier of [-0.12, -0.05, 0.12]) {
      P.yaw = yaw;
      c.gier = gier;
      const frei = getrennt(P, c);
      assert.equal(tr.beimParkenGetrennt(P, c), frei, 'Stellung der beiden Wagen im Bogen');
      if (!frei) continue;
      // Ohne gehaltene Lücke, vor dem Tesla und auf der Autobahn gilt die bisherige Prüfung.
      const vorn = { ...c, x: P.x - dx, s: 2 * P.s - c.s };
      assert(!tr.beimParkenGetrennt(P, vorn), 'Keine Sonderbehandlung für Vordermänner');
      assert(!tr.beimParkenGetrennt(P, { ...c, weg: false }), 'Keine Sonderbehandlung auf der Autobahn');
      const halt = arrival.held;
      arrival.held = null;
      assert(!tr.beimParkenGetrennt(P, c), 'Keine Sonderbehandlung beim manuellen Fahren');
      arrival.held = halt;
    }
  }
}
