// Was der Baukasten der Orte im Speicher behält (src/world/kit/citycore.js raeumen, city.js neuerOrt; Issue 659), ohne Grafik:
//   node tools/bausteinspeicher-test.mjs
//
// 1. Ein Baustein, den lange kein Ort gebraucht hat, wird weggeräumt; einer in Gebrauch und einer, der gehalten wird, bleiben.
//    Nach seinen Maßen zu fragen, baut einen weggeräumten nicht wieder.
// 2. Über eine lange Fahrt durch viele Orte wächst der Vorrat nicht mit jedem Ort (bis 29.12.2026: 15 MB je Ort, für immer).
//    Und was weggeräumt ist, hält auch sonst niemand fest: Der Platzplan (formOf) hielt jedes Haus, nach dessen Form er
//    einmal gefragt hatte, 106 MB nach 30 Orten.
// 3. Ein Ort, der noch steht und erst zum Teil gebaut ist, verliert nichts, auch wenn viele weitere geplant werden.
// 4. Alles sieht genauso aus wie ohne Wegräumen, auch ein Ort, in den man zurückkommt, und die Zufallsfolge des Spiels läuft
//    genauso.
// 5. Der eigene Brunnen eines Orts geht mit ihm, und umsonst vorbereitet verschiebt er die Zufallsfolge nicht.
import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { installDom } from './lib/fakedom.mjs';

installDom();
setFlagsFromString('--expose_gc');
const aufraeumen = runInNewContext('gc');
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { makeKit, naechsterOrt, stumm } = await import('../src/world/kit/citycore.js');
const { places } = await import('../src/map/graph.js');
const { Towns } = await import('../src/world/xxl/towns.js');
const { squareOf, brunnenRadius } = await import('../src/world/xxl/plan.js');
const { passOf } = await import('../src/world/kit/brunnenpass.js');

let zahl = 0;
let falsch = 0;
const ok = (wahr, text) => {
  zahl++;
  if (wahr) return;
  falsch++;
  console.error('✘ ' + text);
};
/** Der Zufall des Spiels, von vorn. */
const wuerfel = (keim) => {
  let a = keim;
  Math.random = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
wuerfel(1);

// --- 1. ein kleiner Baukasten ------------------------------------------------------------------------------------------
{
  const gebaut = {};
  const kiste = (name) => ({
    kind: 'house', far: true,
    make(b) {
      gebaut[name] = (gebaut[name] ?? 0) + 1;
      b.F.box(0, 0, 0, 1 + Math.random(), 1, 1, 0xffffff);
      return { hoch: 1 };
    },
  });
  const kit = makeKit(W, Object.fromEntries(['alt', 'neu', 'gehalten'].map((n) => [n, kiste(n)])));
  naechsterOrt();
  const alt = kit.geo('alt');
  kit.geo('alt', true);
  kit.geo('gehalten');
  kit.hold('gehalten');
  kit.geo('neu');
  let frei = 0;
  for (const g of [alt.tint, alt.fixed, alt.gloss]) g?.addEventListener('dispose', () => frei++);
  const maße = kit.info('alt');
  const nr = naechsterOrt();
  kit.geo('neu');
  const weg = kit.raeumen(nr);
  ok(weg.join() === 'alt', `Weggeräumt: „${weg}“ statt „alt“`);
  ok(!kit.built('alt') && !kit.built('alt', true) && kit.built('neu') && kit.built('gehalten'), 'Es fehlt der falsche Baustein');
  ok(frei > 0, 'Die Formen des weggeräumten Bausteins bleiben auf der Grafikkarte');
  ok(kit.info('alt') === maße && gebaut.alt === 2 && !kit.built('alt'), `Nach den Maßen gefragt: ${gebaut.alt - 2} mal neu gebaut`);
  const neu = kit.geo('alt');
  const breite = (g) => Math.max(...g.fixed.attributes.position.array);
  ok(neu !== alt && gebaut.alt === 3 && kit.info('alt').hoch === 1 && breite(neu) === breite(alt), `Gebraucht: Er entsteht neu und genauso breit (${breite(neu)} statt ${breite(alt)})`);
  kit.unref('gehalten');
  ok(!kit.built('gehalten'), 'Losgelassen: weg, wie bisher');
  // stumm gebaut und die Würfe noch offen: Auch nach dem Wegräumen zieht der erste gewöhnliche Abruf sie nach, einmal
  const stiller = makeKit(W, { leise: kiste('leise') });
  stumm(() => stiller.geo('leise'));
  stiller.raeumen(naechsterOrt() + 1);
  let n = 0;
  const w = Math.random;
  Math.random = () => (n++, w());
  stiller.geo('leise');
  const einmal = n;
  stiller.geo('leise');
  Math.random = w;
  ok(einmal > 0 && n === einmal, `Die gestundeten Würfe: ${einmal} nachgezogen, beim zweiten Abruf noch ${n - einmal}`);
  // eine Spielart (statt) zahlt die Würfe ihrer Grundform schon, wenn man nur nach ihren Maßen fragt, ob weggeräumt oder nicht
  const zahlt = (raeumt) => {
    const k = makeKit(W, { leise: kiste('leise'), laut: { ...kiste('laut'), statt: 'leise' } });
    stumm(() => k.geo('laut'));
    if (raeumt) k.raeumen(naechsterOrt() + 1);
    n = 0;
    Math.random = () => (n++, w());
    k.info('laut');
    const gefragt = n;
    k.geo('laut');
    Math.random = w;
    return `${gefragt} beim Fragen, ${n - gefragt} beim Bauen`;
  };
  ok(zahlt(true) === zahlt(false) && !zahlt(false).startsWith('0'), `Spielart weggeräumt: ${zahlt(true)}, sonst ${zahlt(false)}`);
}

// --- 5. Ortsbrunnen ----------------------------------------------------------------------------------------------------
// Jeder Ort hat seinen eigenen, der mit ihm geht. Sein Garten, den sich alle mit denselben Maßen teilen, hielt den ersten
// davon für immer fest (29 Stück, 21 MB). Und wer im letzten Augenblick vor dem Ort abbog, zahlte dessen Würfe später doppelt.
{
  const t = new Towns(null);
  const F = t.kit.fountains;
  const spuren = [];
  const besuch = (place, vorab) => {
    const sec = { kind: 'stadt', place, s0: 1000, s1: 1500, spotS: 1300 };
    const it = { sec };
    if (vorab) for (const _ of t.brunnenVorab(it)) { /* alle Raten */ }
    if (vorab === 'umsonst') return void F.unref(it.brunnen);
    let n = 0;
    const w = Math.random;
    Math.random = () => (n++, w());
    const obj = t.fountain({ r: brunnenRadius(squareOf(sec)), place });
    Math.random = w;
    const { def } = obj.userData.info;
    if (def) spuren.push([def, new WeakRef(F.geo(def))]);
    obj.userData.dispose();
    if (it.brunnen) F.unref(it.brunnen);
    return n;
  };
  const eigene = places.filter((p) => p.cc === 'DE' && F.ortsbrunnen(passOf(p), p.key)).slice(0, 40);
  for (const p of eigene) besuch(p.i); // (der erste Besuch baut auch den Garten, der bleibt)
  for (const p of eigene) {
    const vorher = besuch(p.i);
    besuch(p.i, 'umsonst');
    const dann = besuch(p.i);
    ok(vorher > 0 && dann === vorher, `${p.name}: Der Brunnen zieht ${dann} Zahlen statt ${vorher}, wenn er davor einmal umsonst vorbereitet war`);
  }
  await new Promise((r) => setTimeout(r, 0));
  aufraeumen();
  const da = spuren.filter(([, ref]) => ref.deref());
  ok(spuren.length === 120 && !da.length, `${da.length} von ${spuren.length} Ortsbrunnen, die niemand mehr sieht, hält noch jemand fest: ${da.slice(0, 5).map((x) => x[0])}`);
}

// --- 2. bis 4. Orte ----------------------------------------------------------------------------------------------------
const city = createCityKit(W);
const kits = [city.town, city.street, city.fountains, city.rest, city.landmarks, city.people];
// (jede Fassung, die ein Baukasten herausgibt, gemerkt: Was davon noch bei ihm liegt, ist sein Vorrat)
const heraus = new Map();
const gesehen = new WeakSet();
const spuren = [];
for (const k of kits) {
  const { geo } = k;
  k.geo = (name, far, ...rest) => {
    const g = geo(name, far, ...rest);
    if (g) {
      const alles = geo(name, far);
      heraus.set(name + '|' + !!far, [k, name, !!far, new WeakRef(alles)]);
      const form = alles.fixed ?? alles.tint;
      if (form && !gesehen.has(form)) {
        gesehen.add(form);
        spuren.push([name, !!far, k, new WeakRef(form)]);
      }
    }
    return g;
  };
}
const vorrat = () => {
  const da = new Set();
  let mb = 0;
  for (const [k, name, far, ref] of heraus.values()) {
    const g = ref.deref();
    if (!g || !k.built(name, far) || da.has(g)) continue;
    da.add(g);
    for (const form of [g, g.winter]) if (form) for (const x of Object.values(form)) if (x?.isBufferGeometry) mb += Object.values(x.attributes).reduce((s, a) => s + a.array.byteLength, x.index?.array.byteLength ?? 0) / 1048576;
  }
  return { stueck: da.size, mb };
};
const orte = places.filter((p) => p.pop > 40000 && p.cc === 'DE');
const reise = Array.from({ length: 18 }, (_, i) => orte[Math.floor((i * orte.length) / 18)]);
const baue = (p, lazy = false) => city.buildTown(city.planTown(p, { seed: 7, len: 420 }), { lazy, land: p });
const verlauf = [];
let steht = null;
for (const p of reise) {
  const ort = baue(p);
  if (steht) city.release(steht);
  steht = ort;
  verlauf.push(vorrat());
}
const hoch = (von, bis) => Math.max(...verlauf.slice(von, bis).map((v) => v.mb));
console.log(`  Vorrat nach je einem Ort (MB): ${verlauf.map((v) => v.mb.toFixed(0)).join(' ')}`);
ok(new Set(reise.map((p) => p.key)).size === 18, 'Zu wenige verschiedene Orte');
ok(verlauf[0].mb > 3, `Der erste Ort lässt nur ${verlauf[0].mb.toFixed(1)} MB zurück, so prüft das nichts`);
ok(hoch(9, 18) < hoch(3, 9) * 1.35, `Der Vorrat wächst mit der Fahrt: bis zum 9. Ort ${hoch(3, 9).toFixed(0)} MB, danach bis ${hoch(9, 18).toFixed(0)}`);

// (ein WeakRef hält, was er im selben Zug hergegeben hat: erst einen Zug später aufräumen)
await new Promise((r) => setTimeout(r, 0));
aufraeumen();
{
  const weg = spuren.filter(([name, far, k]) => !k.built(name, far));
  const da = weg.filter(([, , , ref]) => ref.deref());
  ok(weg.length > 200 && da.length < weg.length * 0.05, `${da.length} von ${weg.length} weggeräumten Bausteinen hält noch jemand fest: ${da.slice(0, 6).map((x) => x[0])}`);
  console.log(`  ${weg.length} Bausteine weggeräumt, ${da.length} davon noch im Speicher`);
}

{
  // ein Ort entsteht erst zum Teil (lazy), derweil kommen acht weitere
  const p = reise[5];
  const plan = city.planTown(p, { seed: 7, len: 420 });
  const ort = city.buildTown(plan, { lazy: true, land: p });
  const namen = [...new Set(plan.items.filter((it) => !it.external && city.info(it.name).kind !== 'landmark' && city.kitOf(it.name) !== city.people).map((it) => it.name))].filter((n) => city.kitOf(n).built(n));
  for (const q of reise.slice(10, 18)) city.release(baue(q));
  const fehlt = namen.filter((n) => !city.kitOf(n).built(n));
  ok(namen.length > 20 && !fehlt.length, `Der stehende Ort hat noch zu bauen, ihm fehlen ${fehlt.length} von ${namen.length} Bausteinen: ${fehlt.slice(0, 5)}`);
  while (ort.step());
  city.release(ort);
}

{
  // dieselbe Reise mit und ohne Wegräumen, am Ende zurück in den dritten Ort
  const fahrt = (raeumt) => {
    wuerfel(99);
    let n = 0;
    const w = Math.random;
    Math.random = () => (n++, w());
    const stadt = createCityKit(W);
    let weg = 0;
    for (const k of [stadt.town, stadt.street, stadt.fountains, stadt.rest]) {
      const { raeumen } = k;
      k.raeumen = (vor) => {
        const namen = raeumt ? raeumen(vor) : [];
        weg += namen.length;
        return namen;
      };
    }
    const orte = [...reise.slice(0, 9), reise[2]].map((p) => {
      const o = stadt.buildTown(stadt.planTown(p, { seed: 7, len: 420 }), { land: p });
      const h = [];
      o.traverse((m) => {
        if (!m.geometry) return;
        const a = m.geometry.attributes;
        let s = 0;
        for (const x of [a.position, a.color, a.normal]) if (x) for (let i = 0; i < x.array.length; i += 5) s = (s * 31 + x.array[i]) % 1e6;
        h.push(`${m.name}/${a.position.count}/${m.geometry.index?.count}/${s.toFixed(3)}`);
      });
      stadt.release(o);
      return { name: p.name, teile: h, n };
    });
    Math.random = w;
    return { orte, weg };
  };
  const [ohne, mit] = [fahrt(false), fahrt(true)];
  ok(mit.weg > 50 && ohne.weg === 0, `Nur ${mit.weg} Bausteine weggeräumt, so prüft das nichts`);
  ohne.orte.forEach((o, i) => {
    const m = mit.orte[i];
    ok(o.teile.length > 20 && o.teile.join() === m.teile.join(), `${o.name} (${i + 1}. Ort) steht nach dem Wegräumen anders da: ${o.teile.filter((x, k) => x !== m.teile[k]).length} von ${o.teile.length} Teilen`);
    ok(o.n === m.n, `${o.name} (${i + 1}. Ort): Das Wegräumen verschiebt die Zufallsfolge des Spiels um ${m.n - o.n} Zahlen`);
  });
}

console.log(falsch ? `Bausteinspeicher: ${falsch} von ${zahl} Prüfungen falsch` : `Bausteinspeicher: ${zahl} Prüfungen bestanden`);
process.exit(falsch ? 1 : 0);
