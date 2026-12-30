// Prüfstand für den Rand des Brunnenplatzes (src/world/kit/platzrand.js), ohne Grafik. Bis zum 30.12.2026 endete das Pflaster in
// fast jedem kleinen und mittleren Ort mit einer geraden Kante in einer leeren Wiese.
//   1. Jeder Ort hat Beete an der Pflasterkante und einen Garten dahinter. Ohne die Angaben der Gegend (vorn) steht dort nichts.
//   2. Die Sicht bleibt frei: Vor der Sichtlinie auf das Bauwerk ist nichts höher als NIEDRIG, und nichts verdeckt einen Brunnen.
//   3. Nichts steht auf der Straße, auf dem Gehweg, in einem Haus oder im Fluss, und was auf Rasenhöhe steht, hat Rasen unter sich.
//   4. Der übrige Ort bleibt, wie er ist, und die Zufallsfolge des Spiels auch.
//   5. Weinorte haben Reben, die Heide Heidekraut, und die Orte sehen verschieden aus.
//   6. Die Dreiecke bleiben im Rahmen.
//   7. Straße: Die Gasse hat einen Bordstein, und die Rindenflecken der Platane liegen am Stamm an.
//   node tools/platzrand-test.mjs
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { STREET, isModellstadt, sightBlockers } = await import('../src/world/kit/layout.js');
const { NIEDRIG } = await import('../src/world/kit/platzrand.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { places, townLen, spotIn } = await import('../src/map/graph.js');
const { riverHits } = await import('../src/map/rivers.js');
const { kalender } = await import('../src/world/jahreszeit.js');

let fails = 0;
const ok = (c, t) => {
  if (!c) fails++;
  console.log((c ? '  ✓ ' : '  ✗ ') + t);
};
const kurz = (L, n = 5) => (L.length ? `${L.slice(0, n).join(', ')}${L.length > n ? ` und ${L.length - n} weitere` : ''}` : 'keiner');
const K = createCityKit(W);
const TAG = kalender(Date.UTC(2026, 6, 12, 12));
const HAUS = new Set(['village', 'shop', 'town', 'city', 'region', 'landmark']);
const sekt = (p) => {
  const len = townLen(p.pop);
  return { kind: 'ort', place: p.i, s0: 0, s1: len, spotS: spotIn(p, len), len };
};
// derselbe Baukasten, dem die Angaben der Gegend für den Rand fehlen: So sah der Ort vorher aus
const OHNE = Object.create(K, { planTown: { value: (p, o) => K.planTown(p, { ...o, vorn: null }) } });
const kasten = ({ fp }) => {
  const [c, s] = [Math.abs(Math.cos(fp.ang)), Math.abs(Math.sin(fp.ang))];
  const [hx, hz] = [fp.hw * c + fp.hd * s, fp.hw * s + fp.hd * c];
  return [fp.cx - hx, fp.cx + hx, fp.cz - hz, fp.cz + hz];
};
const treffen = (a, b, p = 0.05) => a[0] < b[1] - p && b[0] < a[1] - p && a[2] < b[3] - p && b[2] < a[3] - p;
const dreiecke = new Map();
const zahl = (name, fern) => {
  const k = name + fern;
  if (!dreiecke.has(k)) {
    const g = [K.street, K.town].find((kit) => kit.list().includes(name)).geo(name, fern);
    dreiecke.set(k, ['tint', 'fixed', 'gloss', 'water', 'light', 'roof'].reduce((n, t) => n + (g[t] ? (g[t].index ? g[t].index.count : g[t].attributes.position.count) / 3 : 0), 0));
  }
  return dreiecke.get(k);
};
const text = (it) => `${it.name}|${it.x.toFixed(3)}|${(it.y ?? 0).toFixed(3)}|${it.z.toFixed(3)}|${(it.ry ?? 0).toFixed(3)}|${it.tint}`;

const leer = [];
const kahl = [];
const hoch = [];
const verdeckt = [];
const imWeg = [];
const schwebt = [];
const anders = [];
const bilder = new Set();
const raender = new Map();
let [stuecke, vorher, summe, viel, verglichen] = [0, 0, 0, [0], 0];
for (const [i, p] of places.entries()) {
  if (isModellstadt(p)) continue;
  const plan = townPlan(K, sekt(p), '', TAG);
  const rand = plan.items.filter((it) => it.rand);
  stuecke += rand.length;
  raender.set(p.name, rand.map((it) => it.name));
  bilder.add(rand.map((it) => `${it.name}${Math.round(it.x)}/${it.tint}`).join());
  if (!rand.some((it) => it.name.startsWith('rand:beet'))) kahl.push(p.name);
  if (rand.length < 4) leer.push(p.name);
  // Sichtlinie: 4 m hinter dem Pflaster des Hauptplatzes, vor ihm liegt die Wiese
  const sq = plan.squares[0];
  const lineD = STREET.pave;
  const tris = rand.reduce((n, it) => n + zahl(it.name, false), 0);
  summe += tris;
  if (tris > viel[0]) viel = [tris, p.name];
  const fest = plan.items.filter((it) => !it.rand && HAUS.has(K.info(it.name).kind)).map(kasten);
  const gruen = plan.items.filter((it) => /^(plaza|lawn)/.test(it.name)).map(kasten);
  for (const it of rand) {
    const b = kasten(it);
    const d = it.x > 0 ? b[0] - STREET.curbR : STREET.curbL - b[1];
    if (it.x > 0 && -it.z < sq.u0 && d < sq.d1 + 4 && it.fp.h > NIEDRIG + 0.061) hoch.push(`${p.name}: ${it.name} ${it.fp.h} m`);
    if (d < lineD || fest.some((h) => treffen(h, b)) || (plan.river && riverHits(plan.river, b[0], b[1], -b[3], -b[2], plan.river.bank))) imWeg.push(`${p.name}: ${it.name} bei ${it.x.toFixed(0)}, ${(-it.z).toFixed(0)} m`);
    if (it.y > 0.05 && !gruen.some((g) => it.x > g[0] - 0.02 && it.x < g[1] + 0.02 && it.z > g[2] - 0.02 && it.z < g[3] + 0.02)) schwebt.push(`${p.name}: ${it.name}`);
  }
  if (plan.fountains.some((f) => sightBlockers({ items: rand }, f).length)) verdeckt.push(p.name);
  // der Ort ohne den Rand: Stück für Stück derselbe (nur einzelne Bäume weichen den Zeilen eines Weinbergs)
  if (i % 9 === 0) {
    const alt = townPlan(OHNE, sekt(p), '', TAG);
    verglichen++;
    vorher += alt.items.filter((it) => it.rand).length;
    const neu = new Set(plan.items.filter((it) => !it.rand).map(text));
    const fehlt = alt.items.filter((it) => !neu.has(text(it)));
    if (neu.size > new Set(alt.items.map(text)).size || fehlt.some((it) => !it.tiefe || K.info(it.name).kind !== 'tree')) anders.push(`${p.name} (${fehlt.map((it) => it.name).slice(0, 2)})`);
  }
}
const n = raender.size;
console.log('1. Der Rand');
ok(kahl.length < 0.03 * n && leer.length < 0.03 * n, `${n} Orte, ${stuecke} Stücke: Beete an der Pflasterkante fehlen in ${kahl.length} (${kurz(kahl)}), fast leer sind ${leer.length} (${kurz(leer)})`);
ok(verglichen > 40 && vorher === 0, `ohne die Angaben der Gegend bliebe der Rand leer (${verglichen} Orte)`);
console.log('2. Sicht');
ok(!hoch.length, `vor der Sichtlinie auf das Bauwerk ist nichts höher als ${NIEDRIG} m (zu hoch: ${kurz(hoch)})`);
ok(!verdeckt.length, `kein Stück steht vor einem Brunnen (verdeckt: ${kurz(verdeckt)})`);
{
  // Gegenprobe: ein Zaun mitten in der Sichtlinie fiele auf
  const plan = townPlan(K, sekt(places.find((p) => p.name === 'Seesen')), '', TAG);
  const f = plan.fountains[0];
  const wand = { name: 'rand:hecke', fp: { cx: f.x * 0.6 + STREET.eye * 0.4, cz: f.z + 12, hw: 8, hd: 8, ang: 0, h: 3 } };
  ok(sightBlockers({ items: [wand] }, f).length === 1, 'eine drei Meter hohe Hecke vor dem Brunnen fiele auf');
}
console.log('3. Stand');
ok(!imWeg.length, `nichts steht auf der Straße, dem Gehweg, in einem Haus oder im Fluss (falsch: ${kurz(imWeg)})`);
ok(!schwebt.length, `nichts schwebt über dem blanken Boden (falsch: ${kurz(schwebt)})`);
console.log('4. Der übrige Ort');
ok(!anders.length, `der Ortsplan daneben ist derselbe (anders: ${kurz(anders)})`);
{
  const wuerfe = (kit) => {
    const echt = Math.random;
    let w = 0;
    Math.random = () => (w++, echt());
    for (const name of ['Seesen', 'Bispingen', 'Bacharach']) townPlan(kit, sekt(places.find((p) => p.name === name)), '', TAG);
    Math.random = echt;
    return w;
  };
  ok(wuerfe(K) === wuerfe(OHNE), 'der Rand zieht nichts aus Math.random');
}
console.log('5. Je Ort anders');
{
  const hat = (name, was) => raender.get(name)?.includes('rand:' + was);
  const wein = ['Rüdesheim', 'Bacharach', 'Cochem', 'Traben-Trarbach', 'Eltville am Rhein'].filter((o) => raender.has(o));
  const ohne = wein.filter((o) => !hat(o, 'reben'));
  ok(wein.length >= 4 && !ohne.length && hat('Bispingen', 'heide') && !hat('Büsum', 'reben'), `Reben in ${wein.join(', ')}, Heidekraut in Bispingen (ohne: ${kurz(ohne)})`);
  const arten = ['hecke', 'staketen', 'jaegerzaun', 'gartenmauer', 'feldsteinmauer', 'ziegelmauer', 'lavendel', 'karg', 'staude', 'busch'];
  const nie = arten.filter((a) => ![...raender.values()].some((r) => r.includes('rand:' + a)));
  ok(bilder.size > 0.97 * n && !nie.length, `${bilder.size} von ${n} Orten haben ihren eigenen Rand (nie gebaut: ${kurz(nie)})`);
}
console.log('6. Dreiecke');
ok(summe / n < 15000 && viel[0] < 26000, `im Mittel ${Math.round(summe / n)} aus der Nähe, höchstens ${viel[0]} (${viel[1]})`);
{
  const L = K.street.list().filter((k) => k.startsWith('rand:'));
  const schwer = L.filter((k) => zahl(k, false) > 1500 || (zahl(k, false) > 200 && zahl(k, true) > 0.55 * zahl(k, false)));
  ok(L.length === 14 && !schwer.length, `${L.length} Bausteine, keiner über 1500 Dreiecke, in der Ferne höchstens gut halb so viele (falsch: ${kurz(schwer.map((k) => `${k} ${zahl(k, false)}/${zahl(k, true)}`))})`);
}
console.log('7. Straße');
/** Dreiecke eines Bausteins: [[x, y, z] × 3, Farbe]. */
function* flaechen(name) {
  const g = K.street.geo(name, false).fixed;
  const { position: P, color: C } = g.attributes;
  const I = g.index;
  for (let i = 0; i < (I ? I.count : P.count); i += 3) {
    const e = [0, 1, 2].map((k) => (I ? I.getX(i + k) : i + k));
    yield [e.map((v) => [P.getX(v), P.getY(v), P.getZ(v)]), e.map((v) => [C.getX(v), C.getY(v), C.getZ(v)])];
  }
}
{
  let kante = 0;
  for (const [[a, b, c]] of flaechen('gasse')) if ([a, b, c].every((q) => Math.abs(Math.abs(q[0]) - 3.5) < 1e-4) && Math.max(a[1], b[1], c[1]) - Math.min(a[1], b[1], c[1]) > 0.1) kante++;
  ok(kante === 4, `die Gasse hat auf beiden Seiten einen Bordstein (${kante} von 4 Dreiecken senkrecht an der Fahrbahn)`);
}
{
  // Kein Dreieck am Stamm (1 bis 3,2 m) spannt weit um ihn herum: Als ebene Flecken standen sie am Rand ab wie Klebezettel (17 cm)
  const T = [...flaechen('treePlatane')].filter(([e]) => e.every((q) => q[1] > 0.9 && q[1] < 3.3 && Math.hypot(q[0], q[2]) < 0.6));
  const farbe = ([, c]) => c[0][2] / c[0][0];
  const toene = [...new Set(T.map((t) => farbe(t).toFixed(2)))];
  const breit = T.map(([e]) => Math.max(...[0, 1, 2].map((k) => Math.hypot(e[k][0] - e[(k + 1) % 3][0], e[k][2] - e[(k + 1) % 3][2]))));
  ok(T.length > 20 && toene.length >= 2 && Math.max(...breit) < 0.16, `Rinde der Platane: ${T.length} Dreiecke in ${toene.length} Tönen, keins spannt breiter als ${(100 * Math.max(...breit)).toFixed(0)} cm um den Stamm`);
}

console.log(fails ? `${fails} FEHLER` : 'alles in Ordnung');
process.exit(fails ? 1 : 0);
