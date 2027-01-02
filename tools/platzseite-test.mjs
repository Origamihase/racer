// Vom linken Rand der Brunneninsel muss der Blick bis ans andere Ufer bzw. zum Schloss frei sein.
// Geprüft am Ortsplan und am gebauten Ort. Sommer und Advent, auch wenn am Platz ein Markt steht.
import assert from 'node:assert/strict';
import { installDom } from './lib/fakedom.mjs';

installDom();
const { cityKit, townPlan, islandOf, Towns } = await import('../src/world/xxl/towns.js');
const { places, townLen } = await import('../src/map/graph.js');
const { aabb, STREET, sightBlockers } = await import('../src/world/kit/layout.js');
const { Bau } = await import('../src/world/kit/citycore.js');
const platzufer = await import('../src/world/kit/platzufer.js');
const { stelleTag } = await import('../src/game/festzeit.js');
const { marktOf } = await import('../src/data-weihnachtsmarkt.js');
const { weichheit, BUNTLAUB, RINDE } = await import('../src/curve.js');
const { platzseite } = await import('../src/world/kit/platzseite.js');
const { kalender } = await import('../src/world/jahreszeit.js');

const orte = [
  'Hamburg', 'Rostock', 'Konstanz', 'Kreuzlingen', 'Genf', 'Bergen', 'Stavanger',
  'Göteborg', 'Oslo', 'Helsinki', 'Hirtshals', 'Hellesylt', 'Binz', 'Hannover',
  'Friedrichstadt', 'Friedrichshafen', 'Eckernförde', 'Büsum', 'Amsterdam',
];
// Der neue Strand reicht 370 m nach links. Im noch nicht gewählten Zweig läge er
// quer über der Autobahn, auch wenn dort kein Loch für einen Fluss nötig ist.
{
  const THREE = await import('three');
  const stadt = new Towns(new THREE.Group());
  const p = places.find((q) => q.key === 'Binz');
  const len = townLen(p.pop);
  const sec = { kind: 'stadt', place: p.i, frame: 2, s0: 0, s1: len, spotS: Math.round(len * 0.6) };
  const ausfahrt = {}, autobahn = {};
  const rahmen = new Map([[sec.frame, { a: 65, b: 0 }]]);
  stadt.need(sec, ausfahrt);
  stadt.update(1, rahmen, 1, 0, autobahn);
  const ort = stadt.of(sec).group;
  const seite = ort.getObjectByName('Platzseite Binz');
  assert.ok(ort.visible && seite && !seite.visible, 'Ostsee auf der Autobahn im Nachbarzweig');
  stadt.update(2, rahmen, 2, 0, ausfahrt);
  assert.ok(ort.visible && seite.visible, 'Strand nach Wahl der Ausfahrt unsichtbar');
  stadt.update(3, rahmen, 3, 0, autobahn);
  assert.ok(!seite.visible, 'Strand bleibt nach dem Wechsel auf die Autobahn');
  stadt.reset();
}

// Die Bauten am anderen Ufer hängen zusammen (Befund von Codex, 30.12.2026: Am Moleturm schwebten die Geländer, an der
// Holzbrücke in Eckernförde ragten Pfähle durch das Brett und eine Strebe endete in der Luft). Jedes Teil berührt eins, das
// auf Boden oder Wasser steht (Fenster liegen bis 16 cm davor), jeder Stab mit beiden Enden, und kein Pfahl schaut oben aus einem Brett.
function lose(baue) {
  const b = new Bau({ fade: 2, low: 0.86 });
  const teile = [];
  let tief = 0;
  const eimer = [...new Set([b.F, b.G, b.R, b.T])].filter(Boolean);
  // Ein Dach (gable, hip) zählt als ein Teil, auch wenn es aus mehreren Aufrufen besteht.
  const horche = (ziel, art) => {
    const echt = ziel[art];
    if (!echt) return;
    ziel[art] = function (...a) {
      const von = eimer.map((P) => P.ecken);
      tief++;
      const zurueck = echt.apply(ziel, a);
      if (--tief) return zurueck;
      const kasten = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
      eimer.forEach((P, n) => {
        for (let i = von[n] * 3; i < P.ecken * 3; i++) {
          const k = (i % 3) * 2;
          kasten[k] = Math.min(kasten[k], P.roh.p[i]);
          kasten[k + 1] = Math.max(kasten[k + 1], P.roh.p[i]);
        }
      });
      if (kasten[0] < Infinity) teile.push({ art, kasten, a });
      return zurueck;
    };
  };
  for (const P of eimer) for (const art of ['box', 'cyl', 'ball', 'rod', 'quad', 'tri', 'extrude', 'rect', 'lathe']) horche(P, art);
  for (const art of ['gable', 'hip']) horche(b, art);
  for (const _ of baue(b)) { /* in einem Zug */ }
  const nah = (p, q, luft) => [0, 2, 4].every((k) => p[k] < q[k + 1] + luft && q[k] < p[k + 1] + luft);
  const fest = teile.filter((t) => t.kasten[2] < 0.15);
  const offen = new Set(teile.filter((t) => t.kasten[2] >= 0.15));
  for (let i = 0; i < fest.length; i++) for (const t of offen) if (nah(t.kasten, fest[i].kasten, t.art === 'rect' ? 0.16 : 0.07)) { offen.delete(t); fest.push(t); }
  const text = (t) => t.art + ' bei ' + [0, 2, 4].map((k) => ((t.kasten[k] + t.kasten[k + 1]) / 2).toFixed(1)).join(' ');
  const fehler = [...offen].map((t) => 'schwebt: ' + text(t));
  // Bretter sind Vierecke, die nach oben schauen. Lenker und Sättel der Räder vorn am Kai enden frei.
  const bretter = teile.filter((t) => t.art === 'quad' && t.a[1][0] > t.a[0][0] && t.a[2][2] < t.a[0][2] - 1).map((t) => t.a);
  for (const t of teile) if (t.art === 'rod' && t.kasten[4] < -2) for (const [x, y, z] of t.a.slice(0, 2)) if (y > 0.15) {
    const unter = bretter.filter(([p, q, r]) => x > p[0] && x < q[0] && z < p[2] && z > r[2]).map(([p, q]) => p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]) - y);
    const imBrett = unter.some((h) => h > -0.2 && h < 0.36);
    if (!imBrett && !teile.some((q) => q !== t && nah([x, x, y, y, z, z], q.kasten, 0.07))) fehler.push('loses Ende: ' + text(t));
    if (t.a[2] > 0.1 && unter.some((h) => h > -0.2 && y + h < t.kasten[3])) fehler.push('schaut durchs Brett: ' + text(t));
  }
  // Häuser stehen mit der ganzen Fläche auf und nicht ineinander (Codex, 30.12.2026: Hinten endete der Sockel vor der Wand).
  const kaesten = teile.filter((t) => t.art === 'box').map((t) => t.kasten);
  const haeuser = kaesten.filter((k) => k[3] - k[2] > 2.9 && k[1] - k[0] > 4 && k[5] - k[4] > 4 && k[2] > 0.5 && k[2] < 2);
  for (const [i, h] of haeuser.entries()) {
    const wo = ' Haus bei ' + ((h[0] + h[1]) / 2).toFixed(1) + ' ' + ((h[4] + h[5]) / 2).toFixed(1);
    for (const s of [0.02, 0.5, 0.98]) for (const t of [0.02, 0.5, 0.98]) {
      const [x, z] = [h[0] + s * (h[1] - h[0]), h[4] + t * (h[5] - h[4])];
      if (!kaesten.some((k) => k !== h && x > k[0] && x < k[1] && z > k[4] && z < k[5] && Math.abs(k[3] - h[2]) < 0.03)) fehler.push('ohne Boden: ' + wo + ', Tiefe ' + z.toFixed(1));
    }
    for (const g of haeuser.slice(0, i)) if ([0, 2, 4].every((k) => Math.min(h[k + 1], g[k + 1]) - Math.max(h[k], g[k]) > 0.02)) fehler.push('ineinander: ' + wo);
  }
  return { fehler, teile: teile.length, haeuser: haeuser.length };
}
for (const [name, baue] of Object.entries(platzufer)) {
  const { fehler, teile, haeuser } = lose(baue);
  assert.ok(teile > 60 && haeuser >= { gracht: 6, grachtenguertel: 8, binnenhafen: 5, museumshafen: 6, bodensee: 0 }[name], name + ': nur ' + teile + ' Teile und ' + haeuser + ' Häuser gelesen');
  assert.deepEqual(fehler, [], name);
}

const kit = cityKit();
const formen = new Set();
let max = 0;
// Die Bäume am Wasser folgen dem Kalender des Orts. Bis zum 2.1.2027 standen an allen diesen Plätzen das ganze Jahr runde grüne
// Kronen, im Januar direkt neben den kahlen Bäumen der Straße. Gezählt wird ab 2,2 m: Darunter sind es Sträucher und Hecken,
// in Hannover dazu die hohen Hecken am Rand des Gartens, sie bleiben grün. Die Bäume stehen dort hinter dem Schloss.
const laubAm = (p, monat, tag) => Towns.prototype.laubAmOrt.call({ kalender: kalender(+new Date(2026, monat - 1, tag, 12)) }, p);
const kronen = (name, netze) => {
  const n = { gruen: 0, bunt: 0, hoch: 0 };
  for (const m of netze) {
    const { position: p, cwForm: f } = m.geometry.attributes;
    for (let i = 0; f && i < p.count; i++) {
      const art = weichheit(f.getX(i));
      if (p.getY(i) < 2.2 || name === 'Hannover' && p.getZ(i) + m.position.z > -70) continue;
      if (art === 1) n.gruen++;
      else if (art === BUNTLAUB) n.bunt++;
      if (art === 1 || art === BUNTLAUB || art === RINDE) n.hoch = Math.max(n.hoch, p.getY(i));
    }
  }
  return n;
};
for (const name of orte) {
  const p = places.find((q) => q.key === name);
  const [winter, herbst, sommer] = [[1, 20], [10, 22], [7, 15]].map((t) => {
    const gen = platzseite(kit.core, { key: name, x: 0, u: 0, halb: 30 }, false, laubAm(p, ...t));
    for (;;) {
      const { done, value } = gen.next();
      if (done) return kronen(name, value.children);
    }
  });
  assert.ok(sommer.gruen > 30 && !sommer.bunt, name + ' im Juli ohne grüne Kronen: ' + JSON.stringify(sommer));
  assert.ok(herbst.bunt === sommer.gruen && !herbst.gruen, name + ' im Oktober nicht bunt: ' + JSON.stringify(herbst));
  assert.ok(!winter.gruen && !winter.bunt && Math.abs(winter.hoch - sommer.hoch) < 1, name + ' im Januar nicht kahl: ' + JSON.stringify([winter, sommer]));
}
for (const name of orte) {
  const p = places.find((q) => q.key === name);
  const len = townLen(p.pop);
  const sec = { kind: 'stadt', place: p.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6) };
  const insel = islandOf(sec);
  const x = insel.kerb(insel.u) - STREET.pave;
  for (const winter of [false, true]) {
    stelleTag(Date.UTC(2026, winter ? 11 : 6, 12, 12));
    const zeit = winter ? 'winter' : '';
    const wo = name + (winter ? ' im Advent' : ' im Juli');
    const plan = townPlan(kit, sec, zeit);
    const v = plan.platzseite;
    assert.ok(v && v.key === name && Math.abs(v.x - x) < 0.001 && v.u === insel.u && v.halb >= 29, wo);
    for (const it of plan.items) {
      const [x0, x1, z0, z1] = aabb(it.fp);
      if (x0 >= x - 0.3 || x1 < x - 80 || z1 <= -v.u - v.halb || z0 >= -v.u + v.halb) continue;
      assert.fail(wo + ' hinter der Uferkante steht ' + it.name);
    }
    // Beim Anfahren blickt man auf die örtlich linke Stirnwand des ersten Hauses
    // hinter dem Wasser. Prüfen, ob im gebauten Glas an dieser Seite Fenster sind.
    const stirn = plan.items.filter((i) => !i.tiefe && Math.abs(i.x - STREET.curbL + STREET.pave) < 0.01 &&
      i.ry === Math.PI / 2 && -i.z > v.u + v.halb && ['village', 'shop', 'town', 'city'].includes(kit.info(i.name).kind))
      .sort((a, b) => b.z - a.z)[0];
    if (name === 'Genf') assert.ok(stirn, wo + ' keine Häuserzeile');
    if (stirn && -stirn.z - stirn.fp.hw < v.u + v.halb + 14) {
      for (const fern of [false, true]) {
        const g = kit.town.geo(stirn.name, fern);
        const pos = g.gloss?.attributes.position;
        let fenster = 0;
        for (let j = 0; j < (pos?.count ?? 0); j++) if (pos.getX(j) < -g.info.w / 2 - 0.005 && pos.getZ(j) < -0.3) fenster++;
        assert.ok(fenster >= 12, wo + ' kahle Stirnseite ' + stirn.name);
      }
    }
    // Rechts am Kai werden die Seiten der hinteren Häuser sichtbar. In Helsinki steht der
    // rosa Wohnblock rechts der Fähre sogar erst in der zweiten Reihe hinter der Uferkante.
    const haus = { Hirtshals: 'hinterStadt2', Stavanger: 'hinterBlock', Helsinki: 'hinterBlock' }[name];
    if (haus) {
      const haeuser = plan.items.filter((q) => q.name.startsWith(haus) && q.x < x &&
        Math.abs(q.z + v.u) - q.fp.hw < v.halb + (name === 'Helsinki' ? 36 : 13));
      assert.ok(haeuser.length && (name !== 'Helsinki' || haeuser.some((i) => i.x < x - 25)), wo + ' Hinterhaus fehlt');
      for (const i of haeuser) {
        const glas = kit.town.geo(i.name, true).gloss?.attributes.position;
        for (const seite of [-1, 1]) {
          let n = 0;
          if (glas) for (let j = 0; j < glas.count; j++) if (seite * glas.getX(j) > i.fp.hw + 0.01) n++;
          assert.ok(n >= 12, wo + ' kahle Wand am Wasser ' + i.name + ' bei ' + i.x.toFixed(1));
        }
      }
    }
    const f = plan.fountains.find((q) => q.goal);
    assert.ok(f?.island && f.u === insel.u && f.x === insel.x && !sightBlockers(plan, f).length, wo);
    assert.equal(!plan.markt.laden, !!marktOf(p, zeit), wo);
    const ort = kit.buildTown(plan, { grad: winter ? -1 : 21, laub: laubAm(p, winter ? 12 : 7, 12) });
    const bild = ort.getObjectByName('Platzseite ' + name);
    assert.ok(bild && bild.position.x === x && bild.position.z === -v.u && bild.rotation.y === Math.PI / 2, wo);
    const see = bild.getObjectByName('Wasser am Platz');
    assert.equal(kronen(name, bild.children).gruen > 0, !winter, wo + ': Laub der Bäume am Wasser');
    if (name === 'Hannover') assert.equal(see, undefined);
    else {
      assert.ok(see && see.receiveShadow && !see.castShadow && see.position.y > 0 && see.position.y < STREET.top, wo);
      const { position, normal, aUfer } = see.geometry.attributes;
      assert.equal(aUfer.count, position.count);
      // Gespeicherte Normalen überleben das Verschieben der Reihen. Fürs Backface-Culling
      // zählen dagegen die Eckpunkte der einzelnen Dreiecke in der Zeichenreihenfolge.
      const indices = see.geometry.index.array;
      for (let i = 0; i < indices.length; i += 3) {
        const a = indices[i], b = indices[i + 1], c = indices[i + 2];
        const x = position.getX(a), z = position.getZ(a);
        const ny = (position.getZ(b) - z) * (position.getX(c) - x) - (position.getX(b) - x) * (position.getZ(c) - z);
        assert.ok(ny > 0, wo + ' Wasser von oben unsichtbar, Dreieck ' + i / 3);
        // Der Fluss-Shader bildet aus der Querrichtung die Längsrichtung.
        // Bei gespiegelten UVs laufen nachts die Fenster in Bögen zur Mitte.
        const { uv } = see.geometry.attributes;
        const u = uv.getX(a), v = uv.getY(a);
        const flaeche = (uv.getX(b) - u) * (uv.getY(c) - v) - (uv.getY(b) - v) * (uv.getX(c) - u);
        assert.ok(flaeche > 0, wo + ' gespiegelte Wasserachsen, Dreieck ' + i / 3);
      }
      for (let i = 0; i < position.count; i++) {
        assert.ok(normal.getY(i) > 0.99 && Math.abs(see.geometry.attributes.uv.getY(i)) <= aUfer.getX(i) + 1e-4, wo);
        assert.ok(position.getZ(i) + see.position.z < -2 && (position.getZ(i) < -38 || Math.abs(position.getX(i)) < v.halb), wo);
      }
    }
    // In Binz stehen am Strand nur im Sommer Sonnenschirme, höher als alles andere auf dem Sand. Am 30.12.2026 standen sie im Schnee.
    if (name === 'Binz') {
      const hoch = bild.children.filter((m) => m !== see).reduce((n, m) => {
        const p = m.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) if (p.getY(i) > 2.3 && p.getY(i) < 3.3 && p.getZ(i) + m.position.z < -8 && p.getZ(i) + m.position.z > -12.3 && Math.abs(p.getX(i) + m.position.x) < 20) n++;
        return n;
      }, 0);
      assert.ok(winter ? hoch === 0 : hoch > 60, wo + ': ' + hoch + ' Ecken von Sonnenschirmen');
    }
    let dreiecke = 0;
    let frei = 0;
    for (const m of bild.children) {
      const g = m.geometry;
      assert.ok(g.userData.merged, wo + ' bleibt nach der Ausfahrt im Speicher');
      g.addEventListener('dispose', () => { frei++; });
      for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite), wo);
      const pos = g.attributes.position;
      dreiecke += (g.index?.count ?? pos.count) / 3;
      for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 2.2) assert.ok(pos.getZ(i) + m.position.z <= 0.001, wo + ' ragt in den Gehweg');
    }
    // (ein kahler Baum am Kai hat 210 Dreiecke, seine runde Krone 46)
    assert.ok(bild.children.length <= 3 && dreiecke <= (winter ? 7500 : 6000), wo + ' zu aufwendig');
    if (!winter) formen.add(bild.children.map((m) => Buffer.from(m.geometry.attributes.position.array.buffer).toString('base64')).join());
    max = Math.max(max, dreiecke);
    kit.release(ort);
    assert.equal(frei, bild.children.length, wo);
  }
  const start = townPlan(kit, { ...sec, start: true, s0: -300, s1: -300 + Math.max(len, 500), spotS: 0 });
  assert.equal(start.platzseite, undefined, name + ' ohne Insel');
}
assert.equal(formen.size, orte.length, 'Zwei identische Platzseiten');
console.log('Platz am Wasser und Herrenhausen, ' + orte.length + ' Orte im Sommer und Advent. Höchstens ' + max + ' Dreiecke.');
