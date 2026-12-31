// #541. Der Wagen vor der Säule darf auch dann noch im Weg stehen, wenn Adam schon anhalten kann.
// Mit derselben Ankunft, Taste und Verkehrskontrolle wie im Spiel, ohne die grafische Szene.
import assert from 'node:assert/strict';
import { Akku } from '../src/game/akku.js';
import { aktion, ausfuehren } from '../src/game/aktion.js';
import { findPlace } from '../src/map/graph.js';
import { setSceneContext } from '../src/scenes/context.js';
import { hookStop } from '../src/scenes/stop.js';
import { Traffic } from '../src/world/traffic.js';
import { chargeOf, CREEP, dockHalt, stopPlan } from '../src/world/xxl/charge.js';
import { Arrival } from '../src/world/xxl/plan.js';

// Wolfsburg. Bei genau 60 cm bis zum Halt kann das Umrechnen von der Strecke in
// Ortsmeter den Ausschlag geben. Die Freigabe muss zum tatsächlich gefahrenen Weg passen.
{
  const sec = { kind: 'stadt', place: findPlace('Wolfsburg'), s0: 48880, postAt: { u: 730 } };
  const halt = sec.s0 + dockHalt(sec.postAt.u);
  for (const mm of [-1, 0, 1]) {
    const p = { s: halt - CREEP.min + mm / 1000, x: 9, len: 4.8 };
    // 20 cm zwischen den Stoßstangen reichen nicht zum Vorrollen.
    const vorn = { weg: true, s: p.s + 5, len: 4.8, w: 1.9, gier: 0 };
    const plan = stopPlan(sec, p.s, p.x);
    assert.equal(Traffic.prototype.vorlaufFrei.call({ cars: [vorn] }, p, sec), !plan.creep, 'Vorrollgrenze bei ' + p.s);
  }
}

const ort = findPlace('Hanau');
const leer = () => {};
function saeule(art, device, tempo = 0) {
  const sec = { kind: 'stadt', place: ort, s0: 1400, postS: 1700 };
  const u = chargeOf(sec).u;
  const halt = sec.s0 + dockHalt(u);
  sec.postAt = { u, halt: halt - sec.s0 };
  const p = { s: halt - 12, x: 9, len: 4.8, speed: 0, battery: 44 };
  const trip = {
    section: sec, s: p.s, x: p.x, post: art === 'Plan' ? ort : -1, stop: -1,
    setPost(i) { this.post = i; }, setStop(i) { this.stop = i; },
  };
  const arrival = new Arrival();
  arrival.hold = true;
  const bis = halt + p.len / 2 + 0.5;
  const lkw = { s: bis + 5.99, len: 12, w: 2.5, gier: 0, weg: true };
  const traffic = { cars: [lkw], vorlaufFrei: Traffic.prototype.vorlaufFrei };
  const rand = new Map();
  const g = {
    t: 0, device, running: true, player: p, touchUI: device === 'touch', markt: {}, kaugummi: {}, memes: { chargeStart: leer },
    world: { trip: () => trip, chargeSpot: (v, druck) => arrival.chargeSpot(trip, v, druck), charge: (v) => arrival.charge(trip, v) },
    ui: { toast: (text, _, k) => rand.set(k, text), dropKey: (k) => rand.delete(k) },
    routeMark: leer,
  };
  g.akku = new Akku(g);
  setSceneContext({ game: g, xxl: { arrival }, traffic });
  hookStop();
  let starts = 0;
  g.onCharge = () => starts++;
  const bild = (ctl = {}) => {
    g.t++;
    // main.js verarbeitet die Taste in game.update vor der Ankunft in xxlStep.
    ausfuehren(g, ctl);
    g.akku.offerHint();
    const e = arrival.update(trip, [], p.speed, g.t);
    if (e) g.akku.start(e);
  };
  const druck = () => bild({ aktion: aktion(g) });
  if (art === 'Rückwärts') {
    // Der Tacho zeigt den Betrag. R darf weder einen Halt in Vorwärtsrichtung
    // bestellen noch den bereits geplanten Halt in Wolfsburg streichen.
    const ziel = findPlace('Wolfsburg');
    trip.post = ziel;
    p.speed = tempo;
    p.v = -tempo;
    bild();
    assert.equal(aktion(g), '', 'Ladeangebot beim Zurücksetzen');
    assert(!g.akku.chargeOffer(true));
    assert(g.akku.chargeOffer(false, 0), 'Leer in der Zone kann er im Stand noch laden');
    bild({ ladestopp: true });
    assert.equal(arrival.pending, null);
    assert.equal(arrival.wartet, null);
    assert.equal(trip.post, ziel);
    p.v = p.speed = 0;
    bild();
    assert.equal(aktion(g), 'laden');
    lkw.s += 10;
    druck();
    assert.equal(starts, 1, 'Im Stand ist das Laden wieder möglich');
    return;
  }
  if (art === 'Rollen') p.speed = 1;
  bild();
  if (art === 'Plan') bild();
  else {
    assert.equal(aktion(g), 'laden');
    druck();
    p.speed = 0;
    bild();
  }
  for (let i = 0; i < 13; i++) bild();
  assert.equal(aktion(g), 'ladeabbruch', art + ' ' + device);
  assert.match(rand.get('ladenHier'), /Warte auf freie Fahrt/);
  assert.match(rand.get('ladenHier'), device === 'touch' ? /Abbrechen/ : device === 'gamepad' ? /Knopf RB/ : /Taste E/);
  assert.equal(starts, 0);
  assert.equal(g.akku.charging, null);
  assert.equal(arrival.held, null);
  assert.equal(sec.charged, undefined);
  assert.equal(sec.postDone, undefined);
  assert.deepEqual(p, { s: halt - 12, x: 9, len: 4.8, speed: 0, battery: 44 });
  return { arrival, g, sec, p, trip, lkw, bis, rand, bild, druck, starts: () => starts };
}

for (const tempo of [0.15, 1, 3, 4.2]) for (const device of ['keyboard', 'gamepad', 'touch']) saeule('Rückwärts', device, tempo);

for (const art of ['Taste', 'Rollen', 'Plan']) for (const device of ['keyboard', 'gamepad', 'touch']) {
  for (const wie of ['Abbruch', 'Ladetaste', 'Gas', 'Zurück', 'Neustart', 'Letztes Bild', 'Anderes Ziel', 'Frei']) {
    if (wie === 'Ladetaste' && device === 'touch') continue; // L und LB, auf Touch nur der gemeinsame Knopf
    const { arrival, g, sec, p, trip, lkw, bis, rand, bild, druck, starts } = saeule(art, device);
    if (wie === 'Frei') {
      lkw.s = bis + 6.01;
      lkw.gier = 0.05;
      bild();
      assert.equal(starts(), 0, 'Das schräge Heck reicht noch in den Vorrollweg');
      lkw.gier = 0;
      bild();
      assert.equal(starts(), 1);
      assert.ok(g.akku.charging.plan.creep);
      assert.equal(sec.charged, true);
      assert.ok(arrival.held);
      assert.ok(!rand.has('ladenHier'));
    } else {
      // Eine inzwischen neu eingetragene Säule darf auch beim Abbrechen eines geplanten Stopps bleiben.
      const anderes = wie === 'Anderes Ziel';
      if (anderes) trip.post = findPlace('Wolfsburg');
      if (wie === 'Ladetaste') bild({ ladestopp: true });
      if (wie === 'Letztes Bild') lkw.s += 100;
      if (wie === 'Abbruch' || wie === 'Letztes Bild' || wie === 'Anderes Ziel') druck();
      if (wie === 'Neustart') {
        arrival.reset();
        g.akku.reset();
        trip.post = -1;
      }
      if (wie === 'Gas' || wie === 'Zurück') {
        // Auch beim Rückwärtsfahren gibt xxlStep den positiven Betrag p.speed weiter.
        p.gear = wie === 'Gas' ? 'D' : 'R';
        p.speed = 1;
        p.s += p.gear === 'R' ? -0.5 : 0.5;
        trip.s = p.s;
      }
      bild();
      p.speed = 0;
      lkw.s += 100;
      for (let i = 0; i < 4; i++) bild();
      assert.equal(starts(), 0, wie + ': kein nachträglicher Start');
      assert.equal(aktion(g), 'laden', wie);
      assert.doesNotMatch(rand.get('ladenHier') ?? '', /Warte auf freie Fahrt/);
      assert.equal(trip.post, anderes ? findPlace('Wolfsburg') : -1);
      // Ein Druck aus dem alten Bild darf die Säule nicht gleich neu bestellen.
      bild({ aktion: 'ladeabbruch' });
      assert.equal(starts(), 0);
      druck();
      assert.equal(starts(), 1, wie + ': bewusst erneut laden');
    }
    assert.equal(arrival.wartet, null);
  }
}
console.log('Ladesäule: manueller und geplanter Halt, Rollen, Abbrechen und Freigabe auf drei Geräten geprüft');
