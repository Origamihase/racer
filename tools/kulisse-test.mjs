// Der Zielbrunnen ist aus dem ankommenden Wagen zu erkennen (30.12.2026, Eigentümer: „Geh bitte nochmal jede Stadt durch.
// Suche nach Fehlern und Optimierungspotenzial.“):
//   1. brunnenton.js stimmt mit den gebauten Brunnen überein (tools/brunnenton-messen.mjs --pruefen).
//   2. kulisse.js: Farbabstand, Wahl der Farbe und welches Haus hinter dem Brunnen steht, an einfachen Fällen.
//   3. In den Orten, in denen der Brunnen in seiner Wand verschwand, steht er vor einer anderen Farbe.
//   4. Um einen niedrigen Brunnen bleibt der Garten zum Wagen hin flach, und seine Absperrung ist hüfthoch.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { places, townLen } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { STREET } = await import('../src/world/kit/layout.js');
const { passOf } = await import('../src/world/kit/brunnenpass.js');
const { applyZustand } = await import('../src/world/kit/brunnen-zustand.js');
const { BRUNNENTON } = await import('../src/world/kit/brunnenton.js');
const { abstand, dahinter, kontrast, kulissenfarbe, KLAR, ZIEL } = await import('../src/world/kit/kulisse.js');

let fails = 0;
let checks = 0;
const ok = (c, text) => {
  checks++;
  if (c) return;
  fails++;
  console.log('FEHLER: ' + text);
};

// 1. Die Tabelle
try {
  execFileSync(process.execPath, [fileURLToPath(new URL('./brunnenton-messen.mjs', import.meta.url)), '--pruefen'], { encoding: 'utf8', stdio: 'pipe' });
  ok(true);
} catch (e) {
  ok(false, String(e.stderr || e.stdout).slice(0, 400));
}

// 2. Rechnung
ok(abstand(0xffffff, 0xffffff) === 0 && abstand(0xffffff, 0x000000) > 99 && abstand(0xc27c64, 0xb4644f) < 12, 'abstand misst falsch');
const haus = (x, seite, u, name) => ({ x, seite, u, w: 8, d: 11, name });
const zeile = [haus(-1.1, -1, 60, 'neben'), haus(-1.1, -1, 136, 'hinten'), haus(-1.1, -1, 144, 'weiter'), haus(16, 1, 120, 'rechts')];
ok(dahinter(zeile, { x: -0.5, u: 100 })[0]?.name === 'hinten', `hinter dem Brunnen steht ${dahinter(zeile, { x: -0.5, u: 100 })[0]?.name}`);
ok(!dahinter(zeile.slice(0, 1), { x: -0.5, u: 100 }).length, 'ein Haus vor dem Brunnen gilt als Kulisse');
ok(dahinter([haus(16, 1, 130, 'rechts')], { x: 13, u: 100 })[0]?.name === 'rechts', 'rechts der Straße steht nichts dahinter');
const HEIDELBERG = BRUNNENTON.Heidelberg;
for (let saat = 0; saat < 9; saat++) {
  ok(kontrast(HEIDELBERG, kulissenfarbe('Heidelberg', 0xb4644f, [0xb4644f, 0xa9574a], [], saat)) >= ZIEL, `Saat ${saat}: keine deutliche Farbe hinter dem roten Brunnen`);
  ok(kulissenfarbe('Heidelberg', 0xb4644f, [0xf6f2e8, 0xf4efe4], [0xf6f2e8], saat) === 0xf4efe4, `Saat ${saat}: die Farbe des Nachbarn oder eine fremde, obwohl der Ort eine hat`);
}
ok(kulissenfarbe('Heidelberg', 0xf6f2e8, [0xb4644f], [], 1) === 0xf6f2e8 && kulissenfarbe('gibt es nicht', 0x123456, [0xffffff], [], 1) === 0x123456, 'eine Wand, die genügt, wird umgestrichen');
// (auch vor einem mittelgrauen Brunnen, dem keine Farbe des Orts und kein Einzelstück genügt)
for (const [key, ton] of Object.entries(BRUNNENTON)) {
  const f = kulissenfarbe(key, ton, [], [], 0);
  ok(kontrast(ton, f) >= KLAR, `${key}: Für den Brunnen (#${ton.toString(16)}) gibt es keine deutliche Farbe, nur #${f.toString(16)}`);
}

// 3. Orte aus der Durchsicht: Brunnen und Wand hatten dieselbe Farbe. In der SkylineTV-LIVE-Stadt steht hinter dem Brunnen erst nach
// dem Räumen der Sichtlinien das Haus, das der Fahrer sieht
const ORTE = ['Heidelberg', 'Görlitz', 'Illertissen', 'Regensburg', 'Bamberg', 'Passau', 'Narbonne', 'Norderstedt', 'Lübeck', 'Köln', 'Schriesheim', 'Offenburg', 'Gera', 'Petra', 'Zürich', 'Überlingen', 'Prien am Chiemsee', 'Landsberg am Lech', 'Meschede', 'Jämsä', 'Osnabrück', 'Palermo', 'Hagen', 'Lahnstein', 'SkylineTV-LIVE-Stadt', 'Meldorf (Dithmarschen)', 'Frankenmuth', 'Gelbensande', 'Gmund am Tegernsee'];
const kit = createCityKit(W);
const HAUS = new Set(['village', 'shop', 'town', 'city', 'region']);
const farben = new Set();
for (const name of ORTE) {
  const p = places.find((q) => q.name === name);
  if (!p) {
    ok(false, `${name} steht nicht auf der Karte`);
    continue;
  }
  const len = townLen(p.pop);
  const plan = townPlan(kit, { kind: 'stadt', profile: 'stadt', place: p.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6), link: {} });
  const f = plan.fountains.find((q) => q.goal);
  const haeuser = plan.items.filter((it) => !it.tiefe && HAUS.has(kit.kitOf(it.name).info(it.name).kind)).map((it) => {
    const { w, d } = kit.kitOf(it.name).info(it.name);
    return { it, x: it.x, seite: it.x > STREET.curbL ? 1 : -1, u: -it.z, w, d };
  });
  const [h] = dahinter(haeuser, f);
  if (!h) continue; // ein Wahrzeichen oder der freie Himmel
  farben.add(h.it.tint);
  ok(kontrast(BRUNNENTON[p.key], h.it.tint) >= KLAR, `${name}: ${passOf(p).name} (#${BRUNNENTON[p.key].toString(16)}) steht vor ${h.it.name} in fast derselben Farbe (#${h.it.tint.toString(16)}, Abstand ${kontrast(BRUNNENTON[p.key], h.it.tint).toFixed(0)})`);
}
ok(farben.size >= 8, `nur ${farben.size} verschiedene Farben hinter ${ORTE.length} Brunnen`);

// 4. Garten und Absperrung: alles zwischen Brunnen und Wagen unter Kniehöhe
const hoehe = (gruppe, wahl) => {
  let h = 0;
  gruppe.updateMatrixWorld(true);
  gruppe.traverse((o) => {
    if (!o.isMesh || !wahl(o)) return;
    const P = o.geometry.attributes.position;
    for (let i = 0; i < P.count; i++) h = Math.max(h, P.getY(i) + o.position.y);
  });
  return h;
};
for (const [name, soll] of [['Torfhaus', 1.1], ['Heidelberg', 2]]) {
  const p = places.find((q) => q.name === name);
  const g = kit.fountains.forPlace(passOf(p), p.key, 6);
  applyZustand(g, 'zaun', kit.fountains.core, 6);
  const h = hoehe(g, (o) => o.userData.zustand);
  ok(Math.abs(h - soll) < 0.08, `${name}: Die Absperrung ist ${h.toFixed(2)} statt ${soll} m hoch`);
}
const gartenVorn = (key, r) => {
  const p = places.find((q) => q.key === key);
  const g = kit.fountains.forPlace(passOf(p), key, r);
  const ri = g.userData.info.r;
  let h = 0;
  g.updateMatrixWorld(true);
  g.traverse((o) => {
    if (!o.isMesh || o.material === kit.fountains.core.water) return;
    const P = o.geometry.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const [x, y, z] = [P.getX(i), P.getY(i), P.getZ(i)];
      const w = Math.atan2(x, z);
      if (Math.hypot(x, z) > ri + 0.15 && w > -0.5 && w < 0.2) h = Math.max(h, y);
    }
  });
  return [h, r - ri];
};
for (const key of ['Torfhaus', 'Waldbreitbach', 'Clausthal-Zellerfeld']) {
  const [h, rand] = gartenVorn(key, 7);
  ok(rand > 1.1 && h < 0.3, `${key}: Vor dem niedrigen Brunnen steht im Garten etwas ${h.toFixed(2)} m Hohes (Rand ${rand.toFixed(1)} m)`);
}
ok(gartenVorn('Heidelberg', 7)[0] > 0.3, 'Vor einem hohen Brunnen fehlen die Beete');

console.log(`kulisse-test: ${ORTE.length} Orte, ${farben.size} Farben, ${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);
