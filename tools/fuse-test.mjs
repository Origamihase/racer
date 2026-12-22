// Verschmelzen von Teilen (kit/shapes.js fuse und fuseRaten): node tools/fuse-test.mjs
//
// Anlass („Grafik weiter verbessern“, 22.12.2026): Unterwegs stockte das Bild bei jeder Anschlussstelle. Den größten Teil
// ihrer Zeit nahm three.js (mergeVertices), das für jede Ecke eine Zeichenkette baut und nachschlägt. fuse macht es
// seitdem mit Zahlen. Das Ergebnis muss dasselbe bleiben, sonst sähe jedes Haus, jede Figur und jeder Brunnen anders aus,
// und auch die Zufallsfolge des Spiels muss gleich weiterlaufen (jede neue Geometrie zieht für ihre Kennung).
// 1. fuse gibt Zahl für Zahl, was three.js mit denselben Teilen gibt (mergeGeometries, mergeVertices, entartete Dreiecke
//    weg): Körper aus dem Baukasten in Zufallslagen, Haufen mit vielen gleichen Ecken, Werte genau an der Grenze
//    zwischen zwei gerundeten, Teile mit und ohne Index und mit cwForm, mehr als 65535 Ecken. Es zieht gleich oft Zufall
//    und lässt die Teile, wie sie waren.
// 2. fuseRaten gibt dieselben Ecken und Dreiecke wie ein fuse über alles, wenn sich die Stücke keine Ecke teilen, macht
//    nach jedem Stück eine Pause und zieht gleich oft Zufall.
import { installDom } from './lib/fakedom.mjs';

installDom();
const THREE = await import('three');
const { mergeGeometries, mergeVertices } = await import('three/examples/jsm/utils/BufferGeometryUtils.js');
const { formWert } = await import('../src/curve.js');
const S = await import('../src/world/kit/shapes.js');

let checks = 0;
let fails = 0;
const ok = (c, msg) => {
  checks++;
  if (c) return;
  if (++fails <= 20) console.error('FEHLER: ' + msg);
};

let keim = 4711;
const wurf = () => ((keim = (keim * 16807) % 2147483647) - 1) / 2147483646;
const mitte = (weit) => (wurf() - 0.5) * weit;

/** So verschmolz fuse vorher: mit three.js, die Teile auf dieselben Attribute gebracht. */
function wieThree(teile) {
  let list = teile;
  if (list.some((g) => g.index) && list.some((g) => !g.index)) {
    list = list.map((g) => {
      if (g.index) return g;
      const h = g.clone();
      h.setIndex([...Array(g.attributes.position.count).keys()]);
      return h;
    });
  }
  if (list.some((g) => g.attributes.cwForm)) {
    list = list.map((g) => {
      if (g.attributes.cwForm) return g;
      const h = g.clone();
      h.setAttribute('cwForm', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(formWert(null, false)), 1));
      return h;
    });
  }
  const zufall = gezaehlt(() => mergeVertices(mergeGeometries(list), 1e-4));
  const g = zufall.g;
  const idx = g.index.array;
  const pos = g.attributes.position;
  const gleich = (i, j) => i === j || Math.abs(pos.getX(i) - pos.getX(j)) + Math.abs(pos.getY(i) - pos.getY(j)) + Math.abs(pos.getZ(i) - pos.getZ(j)) < 1e-5;
  const keep = [];
  for (let i = 0; i < idx.length; i += 3) {
    if (!gleich(idx[i], idx[i + 1]) && !gleich(idx[i + 1], idx[i + 2]) && !gleich(idx[i], idx[i + 2])) keep.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  g.setIndex(keep);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return zufall;
}

/** Ergebnis von f und wie oft es Zufall zog. */
function gezaehlt(f) {
  const echt = Math.random;
  let n = 0;
  Math.random = () => (n++, echt());
  try {
    return { g: f(), n };
  } finally {
    Math.random = echt;
  }
}

const bytes = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength);
/** Der erste Unterschied zweier Geometrien, sonst null. */
function anders(a, b) {
  const [ka, kb] = [a, b].map((g) => Object.keys(g.attributes).join());
  if (ka !== kb) return `Attribute ${ka} statt ${kb}`;
  for (const k of Object.keys(a.attributes)) {
    const [p, q] = [a.attributes[k], b.attributes[k]];
    if (p.itemSize !== q.itemSize || p.count !== q.count) return `${k}: ${p.count} × ${p.itemSize} statt ${q.count} × ${q.itemSize}`;
    if (!bytes(p.array).equals(bytes(q.array))) return `${k} hat andere Werte`;
  }
  if (a.index.array.constructor !== b.index.array.constructor) return `Index als ${a.index.array.constructor.name} statt ${b.index.array.constructor.name}`;
  if (!bytes(a.index.array).equals(bytes(b.index.array))) return `anderer Index (${a.index.count} statt ${b.index.count})`;
  if (!a.boundingBox.equals(b.boundingBox) || a.boundingSphere.radius !== b.boundingSphere.radius) return 'andere Hülle';
  return null;
}
const inhalt = (list) => list.map((g) => Object.values(g.attributes).map((a) => bytes(a.array).toString('base64')).join() + (g.index ? bytes(g.index.array).toString('base64') : '')).join('|');

// --- Teile -----------------------------------------------------------------------------------------------------------
const farbe = () => Math.floor(wurf() * 0xffffff);
const punkt = (weit) => [mitte(weit), wurf() * 2, mitte(weit)];
const koerper = [
  () => S.box(0.2 + wurf() * 4, 0.2 + wurf() * 3, 0.2 + wurf() * 4, { col: farbe() }),
  () => S.box(1 + wurf(), 1, 1, { round: 0.1, col: farbe() }),
  () => S.rod(0.3, 0.05 + wurf() * 0.2, 0.5 + wurf() * 4, { seg: 5 + Math.floor(wurf() * 8), caps: true, col: farbe() }),
  () => S.rod(0.3, 0.2, 1 + wurf(), { top: true, col: farbe() }), // ohne Index
  () => S.cone(0.2 + wurf(), 1, { col: farbe() }), // Spitze: entartete Dreiecke
  () => S.disc(0.3 + wurf(), { col: farbe() }),
  () => S.bar(punkt(3), punkt(3).map((v) => v + 1), 0.04 + wurf() * 0.1, { col: farbe() }),
  () => S.ball(0.3 + wurf(), { d: 2, col: farbe() }),
  () => S.lathe([[0, 0], [0.6, 0], [0.5, 0.4], [0.2, 1.1], [0, 1.2]], { seg: 8 + Math.floor(wurf() * 8), col: farbe() }),
  () => S.tube([punkt(1), punkt(1), punkt(1)], 0.1, { r1: 0.05, col: farbe() }),
];
/** n Teile in Zufallslagen auf weit Metern; weich: jedes dritte mit cwForm. */
function haufen(n, weit, weich) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const g = koerper[Math.floor(wurf() * koerper.length)]();
    if (weich && i % 3 === 0) g.setAttribute('cwForm', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(formWert(null, true)), 1));
    out.push(S.move(g, { at: [mitte(weit), wurf(), mitte(weit)], rot: [0, wurf() * 6.28, 0] }));
  }
  return out.flat(Infinity);
}
/** Gleiche Würfel auf einem Raster: Sie stoßen Ecke an Ecke. */
const raster = (n) => Array.from({ length: n }, () => S.move(S.box(1, 1, 1, { col: 0x808080, ao: 0 }), { at: [0, 1, 2].map(() => Math.floor(wurf() * 5)) })).flat();
/** Ein Teil aus rohen Zahlen: n Dreiecke, jede Koordinate aus f. */
function roh(n, f, mitIndex) {
  const g = new THREE.BufferGeometry();
  const m = mitIndex ? n + 2 : n * 3;
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: m * 3 }, f), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from({ length: m * 3 }, (_, i) => +(i % 3 === 1)), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(m * 3).fill(0.5), 3));
  if (mitIndex) g.setIndex(Array.from({ length: n * 3 }, (_, i) => Math.floor(i / 3) + (i % 3)));
  return g;
}
// Werte genau zwischen zwei gerundeten, (k + ½) · 1e-4, und knapp daneben, beiderseits der Null: Hier entscheidet die
// letzte Stelle, ob zwei Ecken eine werden
const kante = () => (Math.floor(wurf() * 8 - 4) + 0.5) * 1e-4 + (wurf() < 0.5 ? 0 : mitte(1e-8));
const nullen = [0, -0, 1e-6, -1e-6, 4e-5, -4e-5, 1e-4, -1e-4];

const faelle = [];
for (let i = 0; i < 24; i++) faelle.push([`Haufen ${i}`, haufen(3 + i * 4, 2 + i, i % 2 === 1)]);
for (let i = 0; i < 6; i++) faelle.push([`Würfel auf dem Raster ${i}`, raster(40 + i * 30)]);
for (const mit of [false, true]) for (let i = 0; i < 4; i++) faelle.push([`Rundungsgrenze ${mit ? 'mit' : 'ohne'} Index ${i}`, [roh(300, kante, mit), roh(200, kante, mit)]]);
faelle.push(['mit und ohne Index gemischt', [roh(50, kante, true), roh(50, kante, false)]]);
faelle.push(['Nullen beider Vorzeichen', [roh(200, () => nullen[Math.floor(wurf() * nullen.length)], false)]]);
for (const n of [65535, 65536]) faelle.push([`${n} Ecken`, [roh(n - 2, () => mitte(400), true)]]); // ab hier vier Bytes je Index

// --- 1. fuse ---------------------------------------------------------------------------------------------------------
let ecken = 0;
let geteilt = 0;
let entartet = 0;
for (const [name, teile] of faelle) {
  const vorher = inhalt(teile);
  const alt = wieThree(teile);
  const neu = gezaehlt(() => S.fuse(teile));
  const a = anders(neu.g, alt.g);
  ok(!a, `${name}: fuse gibt etwas anderes als three.js: ${a}`);
  ok(neu.n === alt.n, `${name}: fuse zieht ${neu.n}-mal Zufall statt ${alt.n}-mal, die Zufallsfolge des Spiels verschiebt sich`);
  ok(inhalt(teile) === vorher, `${name}: fuse ändert die Teile`);
  const roheEcken = teile.reduce((n, g) => n + (g.index ?? g.attributes.position).count, 0);
  ecken += roheEcken;
  geteilt += roheEcken - neu.g.attributes.position.count;
  entartet += (roheEcken - neu.g.index.count) / 3;
}
// (die Fälle müssen auch vorkommen, sonst prüft das nichts)
ok(geteilt > ecken * 0.3, `nur ${geteilt} von ${ecken} Ecken fielen zusammen, die Fälle prüfen das Zusammenlegen kaum`);
ok(entartet > 500, `nur ${entartet} entartete Dreiecke in den Fällen`);
ok(S.fuse([]) === null && S.fuse(null, [[]]) === null, 'fuse ohne Teile gibt nicht null');
{
  // dieselben Teile noch einmal, nach kleineren und größeren: Der Arbeitsspeicher trägt nichts weiter
  const [name, teile] = faelle[7];
  ok(!anders(S.fuse(teile), wieThree(teile).g), `${name}: nach anderen Bauten gibt fuse etwas anderes`);
  // verschiedene Attribute: three.js gab nichts zurück und das Bauteil fehlte, fuse sagt es
  const fremd = { weniger: roh(4, kante, false), mehr: roh(4, kante, false) };
  fremd.weniger.deleteAttribute('normal');
  fremd.mehr.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(24), 2));
  for (const [art, g] of Object.entries(fremd)) {
    let grund = null;
    try {
      S.fuse([roh(4, kante, false), g]);
    } catch (e) {
      grund = e.message;
    }
    ok(grund && /Attribut/.test(grund), `ein Teil mit ${art} Attributen als die übrigen: fuse meldet „${grund}“`);
  }
}

// --- 2. fuseRaten ----------------------------------------------------------------------------------------------------
for (let i = 0; i < 8; i++) {
  // Stücke weit auseinander, eines davon leer
  const stuecke = Array.from({ length: 2 + i * 2 }, (_, k) => haufen(2 + k, 6, i % 2 === 1).map((g) => g.applyMatrix4(new THREE.Matrix4().makeTranslation(k * 40, 0, 0))));
  // (cwForm hat dann jedes Stück oder keines, wie bei den Bauwerken)
  stuecke.splice(1, 0, []);
  let pausen = 0;
  const neu = gezaehlt(() => {
    const gen = S.fuseRaten(stuecke);
    for (;;) {
      const r = gen.next();
      if (r.done) return r.value;
      pausen++;
    }
  });
  const alt = wieThree(stuecke.flat());
  const a = anders(neu.g, alt.g);
  ok(!a, `${stuecke.length} Stücke in Raten: anders als am Stück: ${a}`);
  ok(neu.n === alt.n, `${stuecke.length} Stücke in Raten ziehen ${neu.n}-mal Zufall statt ${alt.n}-mal`);
  ok(pausen === stuecke.length, `${stuecke.length} Stücke, aber ${pausen} Pausen`);
}
ok(S.fuseRaten([[], []]).next().done === false && [...S.fuseRaten([[], []])].length === 2, 'fuseRaten ohne Teile');
{
  const gen = S.fuseRaten([[], [null]]);
  let r;
  do r = gen.next();
  while (!r.done);
  ok(r.value === null, 'fuseRaten ohne Teile gibt nicht null');
}

console.log(`Verschmelzen: ${faelle.length} Fälle mit ${ecken} Ecken (${geteilt} fielen zusammen, ${Math.round(entartet)} Dreiecke entartet) wie three.js; ${checks} Prüfungen`);
if (fails) {
  console.error(`${fails} Fehler`);
  process.exit(1);
}
console.log('alles in Ordnung');
