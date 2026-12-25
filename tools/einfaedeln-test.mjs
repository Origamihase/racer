// Vor der Baustelle müssen auch die Wagen weit vor Mini Adam noch halten können.
// Getrennt davon: Wer ganz links fährt, muss zweimal hinüber, auch wenn rechts ein Lkw steht.
import assert from 'node:assert/strict';
import { buehne } from './lib/verkehrslabor.mjs';
import { BAUSTELLE, Baustelle } from '../src/game/baustelle.js';
import { BAU, bakenBetween } from '../src/world/baustelle-plan.js';

// Echte Bestellung mit Platz für alle Schilder, gerade Autobahn ohne Gabelung.
function aufbau(spur, ziel = null) {
  const B = buehne();
  const c = B.auto(1230, spur, 130, { kind: 'transporter' });
  if (ziel !== null) B.wechsle(c, ziel);
  const schilder = [];
  const omi = [];
  const g = {
    player: B.P, traffic: B.tr, S: { blitzer: 0, landmark: 0, elefant: 0 },
    world: { trip: () => ({ section: { kind: 'ab' }, cur: { sections: [{ s1: 10000 }] } }) },
    scenery: { request: (art, s) => schilder.push([art, s]) },
    sayFrisch: (satz, stimmung, opt) => omi.push(opt.wortlaut), later() {},
  };
  B.tr.passive = false;
  const bau = new Baustelle(g);
  bau.next = 0;
  bau.maybeStart();
  return { B, c, bau, schilder, omi };
}

for (const [spur, ziel] of [[0, null], [1, null], [1, 2], [2, 1]]) {
  const { B, c, bau, schilder, omi } = aufbau(spur, ziel);
  const wo = `Spur ${spur}${ziel === null ? '' : ' → ' + ziel}`;
  assert(!bau.zone && !B.tr.work && !schilder.length && !omi.length, `${wo}: Baustelle trotz fehlenden Bremswegs`);
  assert.equal(bau.next, BAUSTELLE.shift);
  // Der vorausfahrende Wagen hat abgebremst. Beim nächsten Versuch ist nun Platz.
  c.speed = 40 / 3.6;
  B.P.s = bau.next;
  bau.update();
  assert(bau.zone && bau.zone.work === B.tr.work, `${wo}: keine Baustelle trotz Platz`);
  const s0 = B.P.s + BAUSTELLE.ahead;
  assert.equal(bau.zone.s0, s0);
  assert.deepEqual(schilder.filter(([art]) => art === 'bauSchild'), [['bauSchild', s0 - BAUSTELLE.sign]]);
  assert.equal(omi.length, 1);
  assert.match(omi[0](), /Baustelle in 1300 Metern/);
  B.P.s = s0 - 975;
  assert.match(omi[0](), /Baustelle in einem Kilometer/);
  B.P.s = s0 - 150;
  assert.equal(omi[0](), null);
}
for (const spur of [2, 3]) assert(aufbau(spur).bau.zone, `Offene Spur ${spur} verschiebt die Baustelle`);
console.log('✓ Erst bei Platz auf beiden linken Spuren aufstellen und ansagen, auch während eines Wechsels');

// Der erste Wechsel läuft schon. Rechts auf der ersten freien Spur steht ein Lkw.
// Jede Bake gegen die Ausrichtung und die volle Länge des Kombis prüfen.
{
  const B = buehne();
  const s0 = 1500;
  B.tr.work = { s0 };
  const c = B.auto(s0 - 96, 0, 80, { kind: 'kombi', bleibt: true });
  B.wechsle(c, 1, { dauer: 3.6, blinken: 1.55, fest: true });
  const lkw = B.auto(s0 + 84, 2, 0, { kind: 'lkw', bleibt: true });
  lkw.halt = true;
  const baken = bakenBetween(0, BAU.taper);
  let luft = Infinity;
  let halt = false;
  B.spiele(45, (t) => {
    if (t > 17) {
      lkw.halt = false;
      lkw.v0 = 80 / 3.6;
    } else if (c.speed < 0.3) halt = true;
    const u = c.s - s0;
    if (u > BAU.taper + c.len) return false;
    const { position, rotation } = c.v.group;
    const cos = Math.cos(rotation.y);
    const sin = Math.sin(rotation.y);
    for (const b of baken) {
      const dx = b.x - position.x;
      const ds = b.u - u;
      const d = Math.max(Math.abs(cos * dx + sin * ds) - c.w / 2, Math.abs(cos * ds - sin * dx) - c.len / 2);
      luft = Math.min(luft, d);
    }
  });
  // Der ganze Bakenfuß ist innerhalb seiner halben Diagonale (42 × 62 cm).
  assert(luft > Math.hypot(0.21, 0.31), `Der Kombi trifft eine Bake (Abstand Mitte der Bake zum Wagen ${luft.toFixed(2)} m)`);
  assert(halt && c.s > s0 + BAU.taper && c.lane === 2, 'Der Kombi soll hinter dem Lkw warten und wieder anfahren');
  console.log(`✓ Vom linken Rand hinter den Lkw, Abstand zur nächsten Bakenmitte mindestens ${luft.toFixed(2)} m`);
}
