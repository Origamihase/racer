// Vor der Baustelle müssen auch die Wagen weit vor Mini Adam noch halten können.
// Getrennt davon: Wer ganz links fährt, muss zweimal hinüber, auch wenn rechts ein Lkw steht.
import assert from 'node:assert/strict';
import { buehne, LANE } from './lib/verkehrslabor.mjs';
import { BAUSTELLE, Baustelle } from '../src/game/baustelle.js';
import { seitenTausch } from '../src/map/linksverkehr.js';
import { estimateSpeech, GONG } from '../src/speech.js';
import { VOICES } from '../src/data.js';
import { BAU, bakenBetween } from '../src/world/baustelle-plan.js';

// Echte Bestellung mit Platz für alle Schilder, gerade Autobahn ohne Gabelung.
function aufbau(spur, ziel = null) {
  const B = buehne();
  const c = B.auto(1230, spur, 130, { kind: 'transporter' });
  if (ziel !== null) B.wechsle(c, ziel);
  return { B, c, ...bestellen(B) };
}

function bestellen(B) {
  const schilder = [];
  const omi = [], rand = [];
  const g = {
    player: B.P, traffic: B.tr, S: { blitzer: 0, landmark: 0, elefant: 0 },
    world: { trip: () => ({ section: { kind: 'ab' }, cur: { sections: [{ s1: 10000 }] } }) },
    scenery: { request: (art, s) => schilder.push([art, s]) },
    running: true, ui: { toast: (t) => rand.push(t) },
    sayFrisch: (satz, stimmung, opt) => omi.push(opt), later() {},
  };
  B.tr.passive = false;
  const bau = new Baustelle(g);
  bau.next = B.P.s;
  bau.maybeStart();
  return { bau, schilder, omi, rand };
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
  assert.match(omi[0].wortlaut(), /Baustelle in 1300 Metern/);
  B.P.s = s0 - 975;
  assert.match(omi[0].wortlaut(), /Baustelle in einem Kilometer/);
  B.P.s = s0 - 150;
  assert.equal(omi[0].wortlaut(), null);
}
for (const spur of [2, 3]) assert(aufbau(spur).bau.zone, `Offene Spur ${spur} verschiebt die Baustelle`);
console.log('✓ Erst bei Platz auf beiden linken Spuren aufstellen und ansagen, auch während eines Wechsels');

// Nach einer Navi-Ansage bei 261 km/h gab es die Warnung erst 656 m vor der Verengung. Der lange
// Satz ließ keine drei Sekunden zum Einordnen mehr. Die Schlange fragt vor und nach dem Gong nach.
{
  const B = buehne();
  B.P.vmax = 261 * 1.08 / 3.6;
  B.P.speed = 261 / 3.6;
  const { bau, omi, rand } = bestellen(B);
  const [ruf] = omi;
  const bei = (meter) => {
    B.P.s = bau.zone.s0 - meter;
    return ruf.wortlaut();
  };
  assert.match(bei(1300), /Baustelle in 1300 Metern/);
  const kurz = bei(656);
  assert.equal(kurz, 'Baustelle! Rechts einordnen.');
  assert.equal(seitenTausch(kurz), 'Baustelle! Links einordnen.');
  assert.equal(bei(656 - GONG.omi * B.P.speed), kurz);
  B.P.speed = 100 / 3.6;
  assert.match(bei(656), /Baustelle in 700 Metern/);
  B.P.speed = B.P.vmax;
  // Wer bis zum Ablauf der Wartefrist dran ist, hat auch nach dem Gong noch einen Satz.
  assert(ruf.stale > 9 && ruf.stale <= 12);
  for (const extra of [0, GONG.omi + 0.05]) {
    const rest = BAUSTELLE.ahead - (ruf.stale + extra) * B.P.speed;
    const satz = bei(rest);
    assert.equal(satz, kurz);
    assert(rest / B.P.speed > 1.35 * estimateSpeech(satz, VOICES.board.rate) + 3);
  }
  // Verschiedene Wartezeiten hinter der vorigen Stimme. Auch beim Nachzählen am Satzende
  // bleiben drei Sekunden, und kein Gong kündigt einen schon verfallenen Satz an.
  for (const kmh of [80, 100, 130, 160, 180, 200, 215, 233, 261, 261 * 1.08]) {
    B.P.speed = kmh / 3.6;
    for (let i = 0; i < 30; i++) {
      const meter = BAUSTELLE.ahead - B.P.speed * ruf.stale * i / 30;
      const nachGong = meter - B.P.speed * GONG.omi;
      const satz = bei(nachGong);
      assert(bei(meter) && satz, `${kmh} km/h, ${meter} m: Gong ohne Satz`);
      const sek = 1.35 * estimateSpeech(satz, VOICES.board.rate);
      assert(nachGong / B.P.speed - sek >= 3, `${kmh} km/h, ${meter} m: zu spät für „${satz}“`);
    }
  }
  assert.equal(bei(400), null);
  ruf.onDrop();
  assert.equal(rand.length, 1);
  assert.match(rand[0], /Baustelle in 400/);
}

// Alle Baken der Verengung gegen die Ausrichtung und die volle Länge des Wagens prüfen.
const baken = bakenBetween(0, BAU.taper);
function abstand(c, u) {
  let luft = Infinity;
  const { position, rotation } = c.v.group;
  const cos = Math.cos(rotation.y);
  const sin = Math.sin(rotation.y);
  for (const b of baken) {
    const dx = b.x - position.x;
    const ds = b.u - u;
    const d = Math.max(Math.abs(cos * dx + sin * ds) - c.w / 2, Math.abs(cos * ds - sin * dx) - c.len / 2);
    luft = Math.min(luft, d);
  }
  return luft;
}

// Der ganze Bakenfuß ist innerhalb seiner halben Diagonale (42 × 62 cm).
const fuss = Math.hypot(0.21, 0.31);

// Der erste Wechsel läuft schon. Rechts auf der ersten freien Spur steht ein Lkw.
{
  const B = buehne();
  const s0 = 1500;
  B.tr.work = { s0 };
  const c = B.auto(s0 - 96, 0, 80, { kind: 'kombi', bleibt: true });
  B.wechsle(c, 1, { dauer: 3.6, blinken: 1.55, fest: true });
  const lkw = B.auto(s0 + 84, 2, 0, { kind: 'lkw', bleibt: true });
  lkw.halt = true;
  let luft = Infinity;
  let halt = false;
  B.spiele(45, (t) => {
    if (t > 17) {
      lkw.halt = false;
      lkw.v0 = 80 / 3.6;
    } else if (c.speed < 0.3) halt = true;
    const u = c.s - s0;
    if (u > BAU.taper + c.len) return false;
    luft = Math.min(luft, abstand(c, u));
  });
  assert(luft > fuss, `Der Kombi trifft eine Bake (Abstand Mitte der Bake zum Wagen ${luft.toFixed(2)} m)`);
  assert(halt && c.s > s0 + BAU.taper && c.lane === 2, 'Der Kombi soll hinter dem Lkw warten und wieder anfahren');
  console.log(`✓ Vom linken Rand hinter den Lkw, Abstand zur nächsten Bakenmitte mindestens ${luft.toFixed(2)} m`);
}

// Erst will der Transporter links am langsameren Vordermann vorbei. Die Baustelle
// kommt einen Schritt später, während er schon blinkt und rechts ein Wagen fährt.
{
  const speed = 100 / 3.6;
  const spieler = { s: 6500 - speed / 60, x: LANE(3), speed, v: speed, len: 4.7, w: 1.9 };
  const B = buehne({ spieler, env: { difficulty: 6500 / 16000, leftOpen: false, rain: 0 } });
  const c = B.auto(7724, 1, 65, { kind: 'transporter', wunsch: 130 });
  B.auto(c.s + 25, 1, 45, { wunsch: 130 });
  B.auto(c.s, 2, 100);
  c.decideIn = 0;
  B.spiele(1 / 60);
  assert.equal(c.change?.to, 0, 'Der Transporter soll selbst zum Überholen ansetzen');
  // Langes Blinken und langsamer Wechsel unabhängig vom Würfel.
  Object.assign(c.change, { delay: 1.55, dur: 3.58 });
  const { bau } = bestellen(B);
  assert.equal(bau.zone?.s0, 7800, 'Trotz Platz keine Baustelle beim Überholen');
  const { s0 } = bau.zone;
  let luft = Infinity;
  B.spiele(30, () => {
    // Auch beim Einordnen die ganze zulässige Zeit brauchen.
    if (c.change?.to === 1) c.change.dur = 3.6;
    const u = c.s - s0;
    if (u > BAU.taper + c.len) return false;
    luft = Math.min(luft, abstand(c, u));
  });
  assert(luft > fuss, `Der Transporter trifft beim Überholen eine Bake (Abstand Mitte der Bake zum Wagen ${luft.toFixed(2)} m)`);
  assert(B.tr.cars.includes(c) && c.s > s0 + BAU.taper && c.lane >= 2, 'Der Transporter soll die Verengung durchfahren');
  console.log(`✓ Überholen beim Aufbau, Abstand zur nächsten Bakenmitte mindestens ${luft.toFixed(2)} m`);
}
