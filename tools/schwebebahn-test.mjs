// Wuppertals Schwebebahn hängt über der Straße (Vohwinkel, plan/ORTE.md): Ihre Beine stehen neben der Fahrbahn zwischen Laternen
// und Wagen, kein Baum wächst hinein, darunter passt jeder Lastwagen durch, und der Wagen kommt dem Tesla links entgegen.
import assert from 'node:assert/strict';
import { installDom } from './lib/fakedom.mjs';
installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { createLandmarkKit, landmarkFor } = await import('../src/world/kit/landmarks.js');
const { STREET, TOWN_LEN, hashKey, sightBlockers } = await import('../src/world/kit/layout.js');
const { QUERSTRASSE, SCHWEBEBAHN, STRECKE, planSchwebebahn } = await import('../src/world/kit/schwebebahn-plan.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { places, townLen } = await import('../src/map/graph.js');
const { marktzeit } = await import('../src/data-weihnachtsmarkt.js');
const { stelleTag } = await import('../src/game/festzeit.js');

const city = createCityKit(W);
const ort = places.find((p) => p.key === 'Wuppertal');
assert.deepEqual(landmarkFor(ort).filter((l) => l.slot === 'strasse').map((l) => l.name), ['schwebebahn']);
for (const p of places) if (p !== ort) assert.ok(!landmarkFor(p).some((l) => l.name === 'schwebebahn'), p.key + ' hat keine Schwebebahn');

const box = (fp) => {
  const [c, s] = [Math.abs(Math.cos(fp.ang)), Math.abs(Math.sin(fp.ang))];
  const [w, d] = [fp.hw * c + fp.hd * s, fp.hw * s + fp.hd * c];
  return [fp.cx - w, fp.cx + w, fp.cz - d, fp.cz + d];
};
const beruehrt = (a, b) => a[0] < b[1] && b[0] < a[1] && a[2] < b[3] && b[2] < a[3];
/** Was einer Stütze im Weg steht (Kronen ganz, Laternen nur mit dem Mast). */
function imWeg(plan) {
  const [bahn] = plan.ueber;
  const beine = [];
  for (let i = 0; i < SCHWEBEBAHN.zahl; i++) for (const s of [-1, 1]) {
    const [x, z] = [bahn.x + s * SCHWEBEBAHN.bein, bahn.z + STRECKE / 2 - i * SCHWEBEBAHN.abstand];
    beine.push([x - SCHWEBEBAHN.fuss[0], x + SCHWEBEBAHN.fuss[0], z - SCHWEBEBAHN.fuss[1], z + SCHWEBEBAHN.fuss[1]]);
  }
  const quer = (plan.tiefe?.quer ?? []).map((q) => [q.side > 0 ? STREET.curbR : STREET.curbL - 5, q.side > 0 ? STREET.curbR + 5 : STREET.curbL, -(q.u + QUERSTRASSE), -(q.u - QUERSTRASSE)]);
  return [...plan.items.filter((it) => it.name !== 'schwebeFuss' && it.fp.h > STREET.top + 0.01).map((it) => [it.name, box(city.info(it.name).kind === 'tree' ? it.fp : (it.fp.thin ?? it.fp))]), ...quer.map((b) => ['Querstraße', b])]
    .filter(([, b]) => beine.some((q) => beruehrt(b, q))).map(([name]) => name);
}

// Der Planer allein (Befund von Codex, 30.12.2026): Ein Mast ohne z machte jeden Versatz zu NaN und sperrte die Straßenseite.
{
  const wagenBei = (u) => ({ it: { z: -u }, art: 'wagen', box: [11.2, 13, -u - 2.45, -u + 2.45] });
  const dinge = [wagenBei(381.4), wagenBei(409.9)];
  const plane = (mehr) => planSchwebebahn({ ab: 370, x: 7.45, sperren: [], dinge: [...dinge, ...mehr] });
  const bild = (p) => [p.u, p.weg.size, ...dinge.map((d) => p.rueckt.get(d.it))].join();
  const allein = plane([]);
  assert.ok(allein.rueckt.size > 0 && allein.weg.size === 0, 'kein Wagen rückt');
  assert.equal(bild(plane([{ it: { x: 12.35, u: 1194 }, art: 'fest', box: [11.75, 12.95, -1194.7, -1193.3] }])), bild(allein), 'ein ferner Mast ändert den Plan');
  // Ein Stamm genau dort, wohin der Wagen gerückt wäre: Er weicht woandershin aus oder entfällt.
  const [it, z] = [...allein.rueckt][0];
  const stamm = [12, 12.4, z - 0.2, z + 0.2];
  const mit = plane([{ it: { z }, art: 'baum', box: stamm, stamm }]);
  for (const d of dinge) if (!mit.weg.has(d.it)) {
    const dz = (mit.rueckt.get(d.it) ?? d.it.z) - d.it.z;
    assert.ok(!beruehrt([d.box[0], d.box[1], d.box[2] + dz, d.box[3] + dz], stamm), 'ein Wagen steht im Baumstamm');
  }
  assert.ok(it);
}

const len = townLen(ort.pop);
/** Parkende Wagen am Bordstein, die in einem anderen Ding stehen (Bäume nur mit dem Stamm). */
const imAnderen = (plan) => {
  const feste = plan.items.filter((it) => it.fp.h > STREET.top + 0.01 && it.x > STREET.curbL - STREET.strip - 2 && it.x < STREET.curbR + STREET.strip + 2).map((it) => [it, box(it.fp.thin ?? it.fp)]);
  return feste.filter(([it]) => it.name.startsWith('car')).flatMap(([it, b]) => feste.filter(([c, q]) => c !== it && beruehrt(b, q)).map(([c]) => it.name + ' in ' + c.name));
};
for (const [monat, tag] of [[6, 12], [11, 12], [0, 3]]) {
  const zeit = new Date(2026, monat, tag, 12).getTime();
  stelleTag(zeit);
  const plan = townPlan(city, { kind: 'stadt', place: ort.i, s0: 5000, s1: 5000 + len, spotS: 5000 + Math.round(len * 0.6), frame: 7 }, marktzeit(zeit));
  const wann = `am ${tag}.${monat + 1}.`;
  assert.equal(plan.ueber.length, 1, wann);
  const [bahn] = plan.ueber;
  const [von, bis] = [-bahn.z - STRECKE / 2, -bahn.z + STRECKE / 2];
  assert.equal(bahn.x, (STREET.curbL + STREET.curbR) / 2);
  // gleich hinter dem Platz: Man sieht sie von dort, wo der Tesla vor dem Brunnen hält
  const platz = Math.max(...plan.squares.filter((q) => q.u0 < len * 0.6 && q.u1 > len * 0.6).map((q) => q.u1));
  assert.ok(von > platz + 4 && von < platz + 20, `${wann}: der erste Bogen steht ${(von - platz).toFixed(1)} m hinter dem Platz`);
  assert.ok(bis < len - 20);
  // alle 11,4 m einer, je Bogen zwei Tröge am Rand des Gehwegs, keiner ragt über den Bordstein oder in den Weg der Fußgänger
  const troege = plan.items.filter((it) => it.name === 'schwebeFuss');
  assert.equal(troege.length, 2 * SCHWEBEBAHN.zahl, wann);
  for (const t of troege) {
    const [x0, x1] = box(t.fp);
    assert.ok(x0 > STREET.curbR || x1 < STREET.curbL, wann + ': ein Trog steht auf der Fahrbahn');
    assert.ok(x1 < STREET.curbR + STREET.strip && x0 > STREET.curbL - STREET.strip, wann + ': ein Trog versperrt den Gehweg');
    const n = (-t.z - von) / SCHWEBEBAHN.abstand;
    assert.ok(Math.abs(n - Math.round(n)) < 1e-6);
  }
  assert.deepEqual(imWeg(plan), [], wann);
  assert.deepEqual(imAnderen(plan), [], wann);
  // Auch als Startort: Dann beginnt der Ort 300 m früher, und die Tafel der nächsten Ladesäule steht schon da.
  const start = townPlan(city, { kind: 'stadt', place: ort.i, s0: -300, s1: 900, start: true, spotS: 0, frame: 7 }, marktzeit(zeit));
  assert.equal(start.ueber.length, 1, wann);
  assert.deepEqual([imWeg(start), imAnderen(start)], [[], []], wann + ' als Startort');
  // Zwischen den Stützen stehen weiter Wagen und Laternen, die Straße ist nicht leer geräumt
  const strecke = plan.items.filter((it) => -it.z > von && -it.z < bis);
  assert.ok(strecke.filter((it) => it.name.startsWith('car')).length >= 2, wann + ': keine parkenden Wagen');
  assert.ok(strecke.filter((it) => it.name.startsWith('lamp')).length >= 3, wann + ': keine Laternen');
  // Lichterketten und Bögen über der Straße hingen mitten im Träger
  for (const it of strecke) if (it.name !== 'schwebeFuss' && it.fp.h > STREET.top + 0.01) {
    const [x0, x1] = box(it.fp.thin ?? it.fp);
    assert.ok(x1 < STREET.curbL + 0.5 || x0 > STREET.curbR - 0.5, `${wann}: ${it.name} steht unter der Bahn auf der Straße`);
  }
  // Gegenprobe: Ein Wagen an einer Stütze und ein Baum daneben fallen auf
  const wagen = strecke.find((it) => it.name.startsWith('car'));
  const vorher = wagen.fp;
  wagen.fp = { ...vorher, cx: troege[0].x, cz: troege[0].z };
  assert.deepEqual(imWeg(plan), [wagen.name]);
  wagen.fp = vorher;
}

// Ein Wagen, der einer Stütze ausweicht, stellt sich vor keinen Brunnen (30.12.2026, citykit-orte1: ein Kombi vor dem Teich).
{
  let geprueft = 0;
  for (const size of ['dorf', 'klein', 'stadt', 'gross']) for (let k = 0; k < 24; k++) {
    const goal = k % 3 ? Math.round(TOWN_LEN[size] * (k % 3 === 1 ? 0.6 : 0.7)) : undefined;
    const plan = city.planTown(ort, { size, seed: hashKey(ort.key) + k * 7919, goal });
    for (const f of plan.fountains) assert.deepEqual(sightBlockers(plan, f).map((i) => plan.items[i].name), [], `${size} Keim ${k}: Sicht auf ${f.kind} verstellt`);
    if (!plan.ueber?.length) continue;
    geprueft++;
    // (Befund von Codex: In seltenen Varianten stand ein Bogen auf der Fahrbahn einer Querstraße)
    assert.deepEqual(imWeg(plan), [], `${size} Keim ${k}: Etwas steht an einer Stütze`);
  }
  assert.ok(geprueft > 20, 'nur ' + geprueft + ' Pläne mit Bahn');
}

// --- Das Modell --------------------------------------------------------------------------------------------------
const kit = createLandmarkKit(W);
for (const fern of [false, true]) {
  const geo = kit.geo('schwebebahn', fern);
  const form = fern ? 'Fernform' : 'Nahform';
  const { w, d, h, tris } = geo.info;
  assert.deepEqual([w, d, h], [9.1, 73.6, 11.2]);
  assert.ok(tris <= (fern ? 3400 : 8200), `${form} hat ${tris} Dreiecke`);
  const ecken = Object.entries(geo).filter(([, g]) => g?.isBufferGeometry).flatMap(([teil, g]) => {
    const p = g.attributes.position;
    return Array.from({ length: p.count }, (_, i) => ({ teil, x: p.getX(i), y: p.getY(i), z: p.getZ(i) }));
  });
  // Über der Fahrbahn hängt nichts tiefer als der Wagenboden (ein Lastwagen ist höchstens 4 m hoch)
  const halb = (STREET.curbR - STREET.curbL) / 2;
  const tief = Math.min(...ecken.filter((e) => Math.abs(e.x) < halb).map((e) => e.y));
  assert.ok(tief > 5.2 && tief < 5.35, `${form}: Durchfahrt ${tief.toFixed(2)} m`);
  assert.ok(ecken.some((e) => e.y < 0.2 && Math.abs(e.x) > halb), form + ': die Beine stehen nicht auf dem Gehweg');
  // Der Wagen hängt links (in Deutschland fährt auch sie rechts) und schaut mit Anzeige und Lichtband zum Tesla
  const vorn = ecken.filter((e) => e.teil === 'light' && e.z > 0);
  assert.ok(vorn.length >= (fern ? 8 : 28), form + ': vorn fehlt das Licht');
  for (const e of vorn) assert.ok(e.x < -0.9 && e.x > -3.2 && e.y > SCHWEBEBAHN.boden, form);
  const glas = ecken.filter((e) => e.teil === 'gloss');
  assert.ok(glas.every((e) => e.x > -3.2 && e.x < -0.8), form + ': Fenster außerhalb des Wagens');
  assert.ok(Math.max(...glas.map((e) => e.z)) > Math.max(...glas.map((e) => e.z).filter((z) => z < 24)) && Math.min(...glas.map((e) => e.z)) < 1, form + ': Bug und Heck');
  console.log(`${form}: ${tris} Dreiecke, Durchfahrt ${tief.toFixed(2)} m`);
}
console.log('Schwebebahn: drei Tage, vierzehn Tröge, freie Durchfahrt');
