// Auf der Baustelle muss auch das Heck zwischen den Baken bleiben. Ein Lkw auf seiner Spurmitte
// kann mit seiner letzten Ecke durch das Schild fahren, wenn er nur seitlich mit der Spur versetzt wird.
import assert from 'node:assert/strict';
import { Beobachter, LANE, buehne } from './lib/verkehrslabor.mjs';
import { BAU, BAU_LEN, bakenBetween, bauGasse } from '../src/world/baustelle-plan.js';

const baken = bakenBetween(0, BAU_LEN + 1);
const s0 = 1730;

// Vier mögliche Trennachsen zwischen gedrehtem Wagen und Bakenfuß (42 × 62 cm, scenery.js).
// Angegeben wird die größte Lücke auf einer Achse. Bei Überschneidung sind alle vier Werte negativ.
function abstand(c, u, b) {
  const { position, rotation } = c.v.group;
  const dx = b.x - position.x;
  const ds = b.u - u; // Fahrt in Richtung -z
  const cos = Math.cos(rotation.y);
  const sin = Math.sin(rotation.y);
  const C = Math.abs(cos);
  const S = Math.abs(sin);
  const w = c.w / 2;
  const l = c.len / 2;
  return Math.max(
    Math.abs(dx) - 0.21 - w * C - l * S,
    Math.abs(ds) - 0.31 - w * S - l * C,
    Math.abs(dx * cos + ds * sin) - w - 0.21 * C - 0.31 * S,
    Math.abs(ds * cos - dx * sin) - l - 0.21 * S - 0.31 * C,
  );
}

for (const spur of [2, 3]) {
  const B = buehne();
  B.tr.work = { s0 };
  const c = B.auto(s0, spur, 80, { kind: 'lkw' });
  const beob = new Beobachter();
  const schritt = 0.25;
  let eng = Infinity;
  let wo;
  for (let u = 0; u <= BAU_LEN; u += schritt) {
    c.s = s0 + u;
    B.tr.place(c, s0);
    beob.bild(B.tr, B.P, schritt / c.speed, u / c.speed, []);
    const g = bauGasse(u);
    const x = c.v.group.position.x;
    assert(x - c.w / 2 >= g.left && x + c.w / 2 <= g.right, `Spur ${spur}, ${u} m: schon die Mitte liegt außerhalb`);
    for (const b of baken) {
      if (Math.abs(b.u - u) > c.len) continue;
      const d = abstand(c, u, b);
      if (d < eng) {
        eng = d;
        wo = `Lkw auf Spur ${spur} bei ${u} m, Bake bei ${b.u} m`;
      }
    }
  }
  assert(Number.isFinite(eng) && eng > 0, `${wo}: Abstand ${eng.toFixed(3)} m`);
  // Blickrichtung gegen den gemessenen Weg je Viertelmeter. Ohne Verschwenkung
  // in der Zeichnung oder in der Messung weichen sie um fast 3 Grad voneinander ab.
  assert(beob.m.gierFehler < 0.05, `Spur ${spur}: ${beob.m.gierFehler}° neben dem Weg`);
  console.log(`✓ ${wo}: mindestens ${eng.toFixed(3)} m Luft`);
}

// Am Ende geht zuerst die linke Reihe auseinander. Beim Zurückfahren nach rechts
// und nach dem Megafonruf schwenkt das Heck noch in die Baken hinter dem Fahrer.
{
  const letzte = baken.filter((b) => b.side === 1).at(-1);
  const auslauf = BAU_LEN - BAU.out;
  for (const [spur, u, ruf] of [[2, auslauf, false], [2, auslauf, true], [3, auslauf, true], [3, letzte.u + 2, true]]) {
    const spieler = { s: s0 + u - 60, x: LANE(spur), speed: 0, v: 0, len: 4.7, w: 1.9 };
    const B = buehne({ spieler });
    B.tr.work = { s0 };
    const c = B.auto(s0 + u, spur, 5, { kind: 'lkw', wunsch: 84, bleibt: ruf });
    if (!ruf) c.decideIn = 0;
    const sofort = ruf && B.tr.megafon(spieler);
    let eng = Infinity, danach = null;
    B.spiele(30, () => {
      const ort = c.s - s0;
      for (const b of baken) {
        if (Math.abs(b.u - ort) < c.len) eng = Math.min(eng, abstand(c, ort, b));
      }
      if (ruf && danach === null && ort > letzte.u + c.len) danach = B.tr.megafon(spieler);
      if (ort > BAU_LEN + 50) return false;
    });
    const lage = `Lkw auf Spur ${spur} ab ${u} m ${ruf ? 'mit Megafon' : 'von selbst'}`;
    assert(eng > 0 && Number.isFinite(eng), `${lage}: ${eng.toFixed(3)} m zur nächsten Bake`);
    if (ruf) assert(!sofort && danach === 1, `${lage}: ${sofort} machen gleich Platz, ${danach} nach der letzten rechten Bake`);
    assert.equal(c.lane, spur === 2 ? 3 : 2, `${lage}: Nach den Baken muss der Spurwechsel möglich sein`);
  }
  console.log('✓ Das Lkw-Heck bleibt beim Spurwechsel am Baustellenende frei, mit und ohne Megafon');
}
