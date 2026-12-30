// Prüft die Regenschirme der Fans am Brunnen (kit/city.js, kit/stadtleben.js lebenPlanen): node tools/fanschirm-test.mjs
//
// 29.12.2026, bei Nacht und Regen in San Francisco gefunden: Im Laden der Wassermassage hing ein schwarzes Stück Stoff in der
// Luft. Es war der Schirm eines Fans, der draußen an der Wand steht. Wer an einer Wand steht, lässt seinen Schirm zu
// (schirm-test), die Fangruppe war dabei vergessen. Betroffen waren zwei von 427 Orten.
//
// In den gebauten Orten steckt bei Regen kein Schirm eines Fans in etwas, das dort steht, gemessen an den Ecken des Schirms und
// am Grundriss der Bausteine. Wo Platz ist, spannen sie ihn weiter auf.
//
// 30.12.2026: Wer einen Schirm dabeihat, wird reihum längs der Straße verteilt und ändert sich, sobald im Ort jemand dazukommt.
// Darum bekommt hier jeder Fan einen, der ihn aufspannen dürfte.
import { installDom } from './lib/fakedom.mjs';

installDom();

const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { figurNetz, GELENK, FACH } = await import('../src/world/kit/figur.js');
const { besetze, stellung, stelleAuf } = await import('../src/world/kit/leben.js');
const HA = await import('../src/world/kit/haltung.js');
const { aabb } = await import('../src/world/kit/layout.js');
const { places, townLen } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  console.log('FEHLER:', msg);
};

const city = createCityKit(W);
const h = HA.neueHaltung();
const o = {};
const B = HA.neueGelenke();
/** Die Ecken des offenen Schirms von w bei Regen, in der Welt. */
function schirm(w) {
  stellung(w, 2.1, null, 1, h, o);
  stelleAuf(w, h, o, 2.1, B);
  const m = GELENK.dach * 12;
  const out = [];
  for (const t of figurNetz(w.look, 0).teile) {
    for (let e = 0; e < t.n; e++) {
      if (t.f[e] !== FACH.schirm) continue;
      const p = [t.p[e * 3], t.p[e * 3 + 1], t.p[e * 3 + 2]];
      out.push([0, 1, 2].map((i) => w.gross * (B[m + i * 3] * p[0] + B[m + i * 3 + 1] * p[1] + B[m + i * 3 + 2] * p[2] + B[m + 9 + i]) + [o.x, w.y, -o.u][i]));
    }
  }
  return out;
}

for (const name of ['Leuna', 'San Francisco', 'Königsbrunn', 'München', 'Hanau']) {
  const p = places.find((q) => q.name === name);
  const len = townLen(p.pop);
  const plan = townPlan(city, { kind: 'stadt', place: p.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6) });
  const g = city.buildTown(plan);
  const fans = g.leben.userData.leute.filter((w) => w.halter && w.halter === g.fans);
  ok(fans.length > 5, `${name}: nur ${fans.length} Fans`);
  const fest = plan.items.filter((it) => it.fp && !it.external && !it.tiefe && it.fp.h > 1.6 && !/^(pavement|plaza|lawn)/.test(it.name) && city.info(it.name).kind !== 'tree').map((it) => ({ it, r: aabb(it.fp) }));
  let hier = 0;
  for (const w of fans) {
    ok(!w.unter || !w.look.schirm, `${name}: ${w.art} (${w.tut}) steht an einer Wand und spannt seinen Schirm auf`);
    if (w.unter || w.tut !== 'winkt' || w.art === 'kind') continue;
    besetze(w, 17, { schirm: true });
    ok(w.look.schirm, `${name}: ${w.art} bekommt keinen Schirm`);
    hier++;
    const ecken = schirm(w);
    ok(ecken.length > 20, `${name}: ${w.art} hat einen Schirm ohne Stoff`);
    for (const { it, r } of fest) {
      const drin = ecken.filter(([x, y, z]) => x > r[0] && x < r[1] && z > r[2] && z < r[3] && y < it.y + it.fp.h);
      ok(!drin.length, `${name}: Der Schirm von ${w.art} (${w.tut}) bei x ${w.x.toFixed(1)}, u ${w.u.toFixed(1)} steckt mit ${drin.length} Ecken in ${it.name}`);
    }
  }
  // Von den beiden Winkenden steht einer an der Wand, der andere hat Platz
  ok(hier === 1, `${name}: ${hier} statt 1 Fan kann seinen Schirm aufspannen`);
  city.release(g);
}

console.log(fails ? `${fails} von ${checks} Prüfungen fehlgeschlagen` : `Schirme der Fans: ${checks} Prüfungen, alle grün`);
process.exit(fails ? 1 : 0);
