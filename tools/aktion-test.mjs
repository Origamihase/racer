// Die gemeinsame Aktionstaste. In jedem Ort die echten Haltebereiche gegeneinander messen, auch
// mit niedriger Ladung und beim Wechsel der Aufschrift genau eine passende Aktion auslösen.
import assert from 'node:assert/strict';
import { aktion, ausfuehren } from '../src/game/aktion.js';
import { WAY } from '../src/game/parts/ziel.js';
import { places, townLen, spotIn } from '../src/map/graph.js';
import { postAt, PARK_STOP_AFTER } from '../src/map/parks.js';
import { POST_ZONE, buchtOf, squareOf, limitsFor } from '../src/world/xxl/plan.js';
import { AUTOMAT, automatOf } from '../src/world/xxl/kaugummi.js';
import { PROFILES } from '../src/game/trip.js';
import { Player } from '../src/game/player.js';
import { ACTIONS, PAD_BUTTONS } from '../src/input.js';
import { hinweisTaste } from '../src/ui/controls.js';
import { AKTIONEN, TOUCH_BUTTONS } from '../src/ui/touch.js';

assert.equal(ACTIONS.KeyE, 'aktion');
assert.equal(ACTIONS.KeyX, 'wiper');
assert.equal(PAD_BUTTONS[5], 'aktion');
assert.deepEqual(TOUCH_BUTTONS.filter((t) => t.action in AKTIONEN || t.action === 'aktion').map((t) => t.action), ['aktion']);

let buchten = 0;
let automaten = 0;
for (const p of places) {
  const len = townLen(p.pop);
  const spotS = spotIn(len);
  const post = postAt(p.i, len, spotS);
  const sec = { id: p.i, kind: 'stadt', s0: 0, s1: len, place: p.i, spotS, postAt: post, postS: post.halt - PARK_STOP_AFTER };
  const b = buchtOf(sec);
  const q = squareOf(sec);
  const a = automatOf(sec);
  const bereiche = [
    [post.u - POST_ZONE.back, post.halt + POST_ZONE.ahead, 'laden'],
    [q.stop - WAY.before, q.stop + WAY.after, 'brunnen'],
  ];
  if (b) {
    buchten++;
    bereiche.push([b.s0, b.s1, 'einparken']);
    const trip = { x: 9, section: sec, cur: { sections: [sec] }, profile: () => ({ ...PROFILES.stadt, kind: 'stadt', sec, closing: 0 }) };
    // Auch ein Wisch vor der Lücke darf dort nie eine zweite Spur finden.
    const lim = {};
    for (trip.s = b.s0 - 20; trip.s <= b.s1 + 1; trip.s += 0.2) {
      limitsFor(trip, lim);
      assert(!lim.extraLane && lim.right === PROFILES.stadt.xmax, p.name);
    }
    // Nach rechts lenken hält den Wagen in der Spur. Nur am echten Bordstein
    // vor und hinter der offenen Lücke darf es dabei eine Schramme geben.
    for (const s of [b.s0 - 20, b.s0 + 1, b.s1 + 1]) {
      const wagen = new Player();
      Object.assign(wagen, { s, x: 9, speed: 20 / 3.6 });
      let schramme = false;
      for (let i = 0; i < 120; i++) {
        trip.s = wagen.s;
        trip.x = wagen.x;
        wagen.setLimits(limitsFor(trip, lim));
        wagen.update(1 / 60, { steer: 1, throttle: 0, brake: 0 }, { wet: 0, grade: 0, kappa: 0 });
        assert(wagen.x <= PROFILES.stadt.xmax, p.name);
        schramme ||= wagen.events.some((e) => e.type === 'rail');
      }
      assert.equal(schramme, s < b.s0 || s > b.s1, p.name + ' am Bordstein bei ' + (s - b.s0) + ' m');
    }
  }
  if (a) {
    automaten++;
    const s = a.s + AUTOMAT.stop.at;
    bereiche.push([s - AUTOMAT.stop.back, s + AUTOMAT.stop.ahead, 'kaugummi']);
  }
  for (const [von, bis] of bereiche) assert(Number.isFinite(von) && Number.isFinite(bis) && von < bis, p.name);
  bereiche.sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < bereiche.length; i++) {
    const [vor, jetzt] = [bereiche[i - 1], bereiche[i]];
    assert(vor[1] < jetzt[0], p.name + ' ' + vor[2] + ' und ' + jetzt[2] + ' überschneiden sich');
  }
}
assert.equal(buchten, places.length, 'Eine Parkbucht pro Ort');
assert(automaten >= 98);

const log = [];
const g = {
  running: true,
  akku: {
    stopOffer: () => true,
    chargeOffer: () => g.akku.hint,
    chargeHere: () => { if (g.akku.hint) log.push(g.akku.wartet ? 'ladeabbruch' : 'laden'); return g.akku.hint; },
    planStop: () => log.push('ladestopp'),
  },
  markt: { press: () => log.push('einparken') },
  wayEpisode: () => log.push('brunnen'),
  kaugummi: { press: () => log.push('kaugummi') },
};
const setze = (art) => {
  g.akku.wartet = art === 'ladeabbruch';
  g.akku.hint = art === 'laden' || g.akku.wartet;
  g.wayHint = art === 'brunnen';
  g.markt.bereit = art === 'einparken';
  g.kaugummi.hint = art === 'kaugummi';
};
for (const art of Object.keys(AKTIONEN)) {
  assert.equal(hinweisTaste(art, 'keyboard', true), 'E');
  assert.equal(hinweisTaste(art, 'gamepad', true), 'RB');
  setze(art);
  assert.equal(aktion(g), art);
  ausfuehren(g, { aktion: art, ladestopp: true, brunnen: true, kaugummi: true });
  assert.deepEqual(log.splice(0), [art]);
  for (const danach of Object.keys(AKTIONEN)) {
    if (danach === art) continue;
    setze(danach);
    ausfuehren(g, { aktion: art });
    assert.deepEqual(log, [], art + ' → ' + danach);
  }
}
setze('');
g.markt.nebenLuecke = true;
assert.equal(aktion(g), '');
ausfuehren(g, { aktion: 'ladestopp' });
ausfuehren(g, { ladestopp: true });
assert.deepEqual(log, [], 'Ladestopp beim Bremsen neben der freien Lücke');
g.markt.nebenLuecke = false;
for (const scene of ['tv', 'charging', 'over']) {
  g[scene] = true;
  assert.equal(aktion(g), '');
  ausfuehren(g, { aktion: 'ladestopp', ladestopp: true });
  assert.deepEqual(log, []);
  g[scene] = false;
}
g.kaugummi.on = true;
assert.equal(aktion(g), 'kaugummi');
ausfuehren(g, { aktion: 'kaugummi', kaugummi: true });
assert.deepEqual(log.splice(0), ['kaugummi']);
g.kaugummi.on = false;
console.log(`${places.length} Orte, ${buchten} Parklücken, ${automaten} Automaten, keine doppelten Aktionen`);
