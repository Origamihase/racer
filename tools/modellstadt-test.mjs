// Prüft die SkylineTV-LIVE-Stadt (src/world/kit/modellstadt.js), Adams erträumte Modellbahnstadt aus dem
// Hamburg-Stream vom 29.03.2018: ein zusätzlicher Ort, der keinen anderen ersetzt oder verändert, mit ganz vielen
// Brunnen, Papphaufen und Straßen nach Zuschauern, im Navi wie in der Welt. node tools/modellstadt-test.mjs
import { readFileSync } from 'node:fs';
import { installDom } from './lib/fakedom.mjs';

installDom();
const G = await import('../src/map/graph.js');
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const L = await import('../src/world/kit/layout.js');
const BP = await import('../src/world/kit/brunnenpass.js');
const M = await import('../src/world/kit/modellstadt.js');
const { MODELLSTADT, profileOf } = await import('../src/world/kit/ortsprofil.js');
const { STAMM } = await import('../src/data.js');
const { folgeTexte } = await import('../src/game/brunnentexte.js');
const { applyZustand } = await import('../src/world/kit/brunnen-zustand.js');
const { wertungFor } = await import('../src/game/wertung.js');
const { MEME_CHAT } = await import('../src/data-memes.js');
const { EXTRA_VARIANTS } = await import('../src/world/kit/nebenbrunnen.js');
const { flaechen, blick } = await import('./lib/ebenen.mjs');

let fails = 0;
const ok = (c, msg) => {
  if (!c) {
    fails++;
    console.log('FEHLER: ' + msg);
  }
};

// --- Karte: der letzte Ort, an der Anschlussstelle Hamburg-Veddel hinter Hamburg ------------------------------------
const p = G.places.find((q) => q.key === MODELLSTADT);
ok(p && p.i === G.places.length - 1, 'die SkylineTV-LIVE-Stadt ist nicht der letzte Ort der Karte (alle anderen behalten ihre Nummer)');
if (!p) process.exit(1);
const nd = G.nodes[p.node];
ok(nd.id === 'AS Hamburg-Veddel', `hängt an ${nd.id} statt an der Anschlussstelle Hamburg-Veddel`);
// wer dort ohne Ziel abfährt, fährt wie bisher nach Hamburg (trip.js: der erste Ort des Knotens)
ok(G.places[nd.places[0].place].key === 'Hamburg' && p.zubKm > nd.places[0].zubKm, 'Hamburg ist nicht mehr der erste Ort an der Ausfahrt Hamburg-Veddel');
ok(p.cc === 'DE' && L.sizeOf(p.pop) === 'gross' && G.townLen(p.pop) === 1200, 'keine Großstadt mit 1,2 km Ortsdurchfahrt');
// das Navi findet den Weg von überall dorthin, von wo es auch nach Hamburg findet
const erreichbar = (i) => G.routeTo(i).cost.reduce((a, c) => a + (Number.isFinite(c) ? 1 : 0), 0);
const hh = G.places.find((q) => q.key === 'Hamburg');
ok(erreichbar(p.i) > 0 && erreichbar(p.i) === erreichbar(hh.i), 'im Navi nicht von überall erreichbar');

// --- Brunnenpass: eigener Hauptbrunnen ohne Figur, kein anderer Ort hat dasselbe Paar ---------------------------------
const pass = BP.passOf(p);
ok(pass && pass.kind === 'fountainBowls' && pass.fig === null && pass.extra === 'mikrofon' && pass.name === 'Mikrofonbrunnen' && !pass.real, 'der Mikrofonbrunnen der Modellstadt fehlt');
ok(pass.zier.includes('laternen') && pass.zier.includes('poller') && !pass.zier.includes('trinkwasser'), 'die Schilder und Laternen passen nicht zum Entwurf');
const texte = folgeTexte(p);
ok(!texte.echt && texte.omi.some((x) => x.includes('Mikrofon')) && texte.omi.some((x) => x.includes('Sechs Bögen')) &&
  texte.blick.some((x) => x.includes('Stativ')), 'OMI und Chat beschreiben den Mikrofonbrunnen nicht');
ok(!/Kein Trinkwasser|Wasserfäden|Schale zu Schale/i.test([...texte.omi, ...texte.chat, ...texte.mega].join(' ')), 'Sprüche vom alten Schalenbrunnen');
const wert = wertungFor(p, { R: () => 0.9 });
ok(wert.strahlen === 12 && wert.spritz > 0, 'die Wertung muss sechs Bögen und sechs Speier zählen');
for (const zustand of ['aus', 'gefroren']) {
  const w = wertungFor(p, { zustand, R: () => 0.9 });
  ok(w.strahlen === 0 && w.spritz === 0, `der Mikrofonbrunnen spritzt im Zustand ${zustand}`);
}
const same = [...BP.allPasses()].filter(([k, q]) => k !== p.key && q.kind === pass.kind && q.fig === pass.fig && q.stone === pass.stone);
ok(same.length === 0, `derselbe Brunnen wie ${same.map(([k]) => k).join(', ')}`);
ok(L.goalName(p) === `${L.fountainName(p)}, SkylineTV-LIVE-Stadt`, `Navi-Ziel „${L.goalName(p)}“`);
ok(profileOf(p).own, 'kein eigener Steckbrief');

// --- Der Plan: ganz viele Brunnen, Papphaufen, Straßen nach Zuschauern, die entführte Figur ---------------------------
const city = createCityKit(W);
// Bei ausgeschalteter Pumpe bleiben nur die waagrechten Wasserflächen der drei Becken.
const mikrofon = city.fountains.forPlace(pass, p.key, 0);
applyZustand(mikrofon, 'aus', city.fountains.core, 6);
const wasser = mikrofon.children.find((m) => m.material === city.fountains.core.water);
const hoehen = new Set();
if (wasser) {
  const pos = wasser.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) hoehen.add(pos.getY(i));
}
ok(hoehen.size === 3, 'bei ausgeschalteter Pumpe fehlt ein Becken oder die Überläufe laufen weiter');
// Aus Augenhöhe schaut man von unten auf den Kopf des Mikrofons. Er hatte keine Unterseite: Aus der Zielkamera sah man
// neben dem Schaft durch ihn hindurch die Häuser dahinter (Code-Audit 11, R59-O9). Rundum aus zwei Abständen, nah und
// fern: im Blick nach oben keine offene Rückseite, am ganzen Brunnen keine zwei Flächen in derselben Ebene.
for (const fern of [false, true]) {
  const { fixed, gloss, light } = city.fountains.geo('Ort:' + p.key, fern);
  const alle = flaechen({ fixed, gloss, light });
  let [hohl, flimmert] = [0, 0];
  for (let i = 0; i < 12; i++) {
    const a = 0.043 + (i / 12) * Math.PI * 2;
    for (const [r, h] of [[4.6, 1.13], [6.7, 1.82]]) {
      const auge = [Math.sin(a) * r + 0.011, h, Math.cos(a) * r + 0.017];
      hohl = Math.max(hohl, blick(alle, auge, [0.003, 3.3, 0.007], 40, 200).hohl);
      flimmert = Math.max(flimmert, blick(alle, auge, [0.003, 1.9, 0.007], r < 5 ? 62 : 44, 240).flimmert);
    }
  }
  const form = fern ? 'Fernform' : 'Nahform';
  if (process.env.ZEIGE) console.log(`Mikrofonbrunnen (${form}): ${Math.round(hohl)} offen, ${Math.round(flimmert)} flimmern`);
  ok(hohl <= 300, `Mikrofonbrunnen (${form}): Von unten sieht man durch ${Math.round(hohl)} Bildpunkte hindurch`);
  ok(flimmert <= 80, `Mikrofonbrunnen (${form}): ${Math.round(flimmert)} Bildpunkte flimmern (zwei Flächen in derselben Ebene)`);
}
city.release(mikrofon);
const place = { key: p.key, name: p.name, lat: p.lat, lon: p.lon, cc: p.cc, n: p.n, pop: p.pop };
for (const seed of [undefined, 3, 11]) {
  const plan = city.planTown(place, { len: 1200, goal: 720, mainKind: L.goalKind(place), ...(seed === undefined ? {} : { seed }) });
  const where = `Plan${seed === undefined ? '' : ' (Keim ' + seed + ')'}`;
  const extra = plan.fountains.filter((f) => !f.goal);
  ok(extra.length >= 40, `${where}: nur ${extra.length} Brunnen neben dem Hauptbrunnen`);
  // jeder Platz ein anderer Brunnen (Art bzw. Spielart der Nebenbrunnen)
  const defs = plan.items.filter((it) => it.fountain !== undefined).map((it) => it.name);
  ok(new Set(defs).size === defs.length, `${where}: zwei Plätze mit demselben Brunnen`);
  ok(extra.every((f) => !f.special), `${where}: Ursprung oder Endgegner in der Modellstadt`);
  // auf jedem Brunnenplatz ein Papphaufen, und weitere am Gehweg
  const piles = plan.items.filter((it) => it.name === 'papphaufen');
  const onSquare = (it) => plan.squares.some((q) => q.kind === 'extra' && -it.z > q.u0 && -it.z < q.u1);
  ok(piles.filter(onSquare).length >= extra.length - 2 && piles.length > extra.length, `${where}: zu wenig Papphaufen (${piles.length})`);
  // Straßenschilder: die Stammgäste zuerst, kein Name zweimal
  const signs = plan.texts.filter((t) => t.name === 'streetSign').map((t) => t.text);
  ok(signs.length >= 12, `${where}: nur ${signs.length} Straßenschilder`);
  ok(new Set(signs).size === signs.length, `${where}: ein Straßenname zweimal`);
  ok(STAMM.slice(0, Math.min(12, signs.length)).every((s, i) => signs[i].startsWith(s.name + '-')), `${where}: Straßen nicht zuerst nach den Stammgästen benannt`);
  ok(signs.every((s) => /^[A-ZÄÖÜ][A-Za-zÄÖÜäöüß0-9]+-(Straße|Weg|Allee|Gasse|Ring|Damm)$/.test(s)), `${where}: Straßenname ${signs.find((s) => !/-(Straße|Weg|Allee|Gasse|Ring|Damm)$/.test(s))}`);
  // ein Schild steht im Gehweg vor einer Querstraße, nicht in einem Haus
  const houses = plan.items.filter((it) => ['village', 'shop', 'town', 'city'].includes(city.info(it.name).kind)).map((it) => L.aabb(it.fp));
  for (const t of plan.texts.filter((q) => q.name === 'streetSign')) {
    ok(houses.every(([x0, x1, z0, z1]) => t.x < x0 - 0.2 || t.x > x1 + 0.2 || t.z < z0 - 0.2 || t.z > z1 + 0.2), `${where}: Straßenschild ${t.text} steht in einem Haus`);
  }
  ok(plan.texts.filter((t) => t.name === 'figurEntfuehrt').length === 1, `${where}: der Sockel der entführten Figur fehlt`);
  ok(!plan.items.some((it) => /^glassTower|^messe$|^deptStore$/.test(it.name)), `${where}: Glastürme, Messe oder Kaufhaus in der Modellbahnstadt`);
  ok(plan.items.every((it) => it.name !== 'papphaufen' || city.info(it.name).h < 0.95), `${where}: Papphaufen zu hoch (verdeckt Brunnen)`);
}
// Auch bei unterschiedlich langen Sichtachsen am Wahrzeichen muss die Insel
// frei bleiben. Bei 720 m stand einmal ein Trinkbrunnen nur 34 m vom Ziel.
const { townPlan } = await import('../src/world/xxl/towns.js');
const len = G.townLen(p.pop);
for (const u of [600, 720, 840]) {
  const plan = townPlan(city, { kind: 'stadt', place: p.i, s0: 5000, s1: 5000 + len, spotS: 5000 + u });
  const ziel = plan.fountains.find(f => f.goal);
  ok(ziel?.island && plan.fountains.length > 40 && plan.fountains.every(f => f.goal || Math.abs(f.u - ziel.u) >= 40),
    `Modellstadt bei ${u} m: Nebenbrunnen fehlen oder stehen zu nah am Ziel`);
}
// die Liste der Brunnen reicht für jeden Platz: Arten und Spielarten zusammen, ohne Sonderbrunnen
const all = M.MODELL_BRUNNEN.length + Object.values(EXTRA_VARIANTS).reduce((a, v) => a + v.length, 0);
const defs = new Set([...M.MODELL_BRUNNEN, ...Object.entries(EXTRA_VARIANTS).flatMap(([k, v]) => v.map((_, i) => (i ? `${k}~${i}` : k)))]);
ok(all >= 50 && defs.size === all && !M.MODELL_BRUNNEN.includes('fountainOrigin') && !M.MODELL_BRUNNEN.includes('fountainBoss'), 'Brunnenliste');

// --- Chat: Zeilen mit Quelle, nur wenn die Stadt Ziel ist oder der Wagen durch sie fährt -------------------------------
const lines = MEME_CHAT.filter((l) => l.startsWith('[modellstadt]'));
// das Stichwort gilt, wenn die Stadt Navi-Ziel ist oder der Wagen durch sie fährt (game/parts/ereignisse.js FACTS)
const facts = readFileSync(new URL('../src/game/parts/ereignisse.js', import.meta.url), 'utf8');
ok(lines.length >= 4 && facts.includes("modellstadt: (g) => hier(g, 'SkylineTV-LIVE-Stadt')"), 'Chat-Zeilen der Modellstadt fehlen');
ok(lines.some((l) => l.includes('Papphaufen')) && lines.some((l) => l.includes('entführt')), 'Chat ohne Papphaufen oder „entführt“');

console.log(`SkylineTV-LIVE-Stadt: Ort ${p.i} an ${nd.id} (${p.zubKm} km), Hauptbrunnen ${L.fountainName(p)}, ${M.strassenNamen(3).join(', ')} …`);
console.log(fails ? `${fails} FEHLER` : 'alles in Ordnung');
process.exit(fails ? 1 : 0);
