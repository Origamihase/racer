// Sammler der Bausteine (kit/citycore.js Part, Bau, huelle, teilung): node tools/sammler-test.mjs
//
// Anlass („Grafik weiter verbessern“, 22.12.2026): Beim ersten Haus, Auto oder Brunnen einer neuen Art stockte das Bild bis
// zu 40 ms, denn jede Ecke wanderte durch wachsende Listen. Seitdem schreibt der Sammler in feste Felder, die er von Baustein
// zu Baustein weiterverwendet. Davon darf kein Baustein etwas merken:
// 1. Jeder ist derselbe, ob er als erster entsteht oder nach hundert anderen, und bleibt es, wenn weitere entstehen.
// 2. Wächst einer über den Platz hinaus, den seine Felder anfangs haben, fehlt nichts und nichts steht doppelt da.
// 3. Jede Normale ist eine Einheit lang, Kasten und Hüllkugel sind die von three.js.
// 4. Ein fertiger Bau ist zu Ende: Wer weiter in ihn zeichnet, merkt es sofort (seine Felder gehören schon dem nächsten).
// 5. Geteilte Ecken: Ein großer Brunnen hat bis zu 100.000 Ecken und wird deshalb in Teilen durchsucht. Jede Ecke findet
//    darin ihr Ebenbild (in allem gleich, das erste seiner Art), und keins steht doppelt da.
import { installDom } from './lib/fakedom.mjs';

installDom();
const THREE = await import('three');
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { Bau, PAL, huelle, teilungRaten } = await import('../src/world/kit/citycore.js');
const { passOf } = await import('../src/world/kit/brunnenpass.js');
const { places } = await import('../src/map/graph.js');

let checks = 0;
let fails = 0;
const ok = (c, msg) => {
  checks++;
  if (c) return;
  if (++fails <= 20) console.error('FEHLER: ' + msg);
};

const TEILE = ['tint', 'fixed', 'gloss', 'water', 'light', 'roof'];
/** Alle Zahlen eines Bausteins, je Eimer und Feld eine Kopie. */
const zahlen = (g) => TEILE.flatMap((t) => (g[t] ? Object.entries(g[t].attributes).map(([k, a]) => [`${t}.${k}`, a.array.slice()]) : []));
const gleich = (a, b) => a.length === b.length && a.every(([k, x], i) => k === b[i][0] && x.length === b[i][1].length && x.every((v, j) => v === b[i][1][j]));

// --- 1. und 3. Jeder Baustein für sich -------------------------------------------------------------------------------
const city = createCityKit(W);
const KITS = ['town', 'street', 'fountains', 'people', 'landmarks', 'rest', 'terminal', 'modellstadt'];
const namen = KITS.flatMap((k) => city[k].list().filter((name, i) => i % 5 === 0 && city[k].geo(name)));
const erst = new Map(namen.map((name) => [name, zahlen(city.kitOf(name).geo(name))]));
let ecken = 0;
let schief = 0;
let hoechste = 0;
for (const name of namen) {
  const g = city.kitOf(name).geo(name);
  ok(gleich(erst.get(name), zahlen(g)), `${name}: Seine Zahlen ändern sich, wenn weitere Bausteine entstehen`);
  for (const t of TEILE) {
    if (!g[t]) continue;
    const N = g[t].attributes.normal.array;
    for (let i = 0; i < N.length; i += 3) if (Math.abs(Math.hypot(N[i], N[i + 1], N[i + 2]) - 1) > 1e-5) schief++;
    ecken += N.length / 3;
    hoechste = Math.max(hoechste, N.length / 3);
    const soll = g[t].clone();
    soll.computeBoundingBox();
    soll.computeBoundingSphere();
    ok(g[t].boundingBox.equals(soll.boundingBox) && g[t].boundingSphere.center.equals(soll.boundingSphere.center) && Math.abs(g[t].boundingSphere.radius - soll.boundingSphere.radius) < 1e-9, `${name}, ${t}: Kasten oder Kugel falsch`);
  }
}
ok(!schief, `${schief} von ${ecken} Normalen sind nicht eine Einheit lang`);
ok(namen.length > 250 && hoechste > 10000, `nur ${namen.length} Bausteine geprüft, der größte mit ${hoechste} Ecken`);
{
  // dieselben in umgekehrter Reihenfolge: Jeder folgt auf einen anderen als eben
  const neu = createCityKit(W);
  for (const name of namen.toReversed()) ok(gleich(erst.get(name), zahlen(neu.kitOf(name).geo(name))), `${name}: sieht anders aus, wenn vorher andere Bausteine entstanden sind`);
}

{
  // … und an kleinen Netzen, in denen jede Ecke einmal die äußerste ist
  let falsch = 0;
  for (let i = 0; i < 300; i++) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 9 + 9 * (i % 3) }, (_, k) => Math.sin(i * 7.3 + k * 1.7) * 10), 3));
    const soll = g.clone();
    huelle(g);
    soll.computeBoundingBox();
    soll.computeBoundingSphere();
    if (!g.boundingBox.equals(soll.boundingBox) || !g.boundingSphere.center.equals(soll.boundingSphere.center) || Math.abs(g.boundingSphere.radius - soll.boundingSphere.radius) > 1e-9) falsch++;
  }
  ok(!falsch, `${falsch} von 300 kleinen Netzen: Kasten oder Kugel falsch`);
}

// --- 2. Wachsen ------------------------------------------------------------------------------------------------------
{
  const kiste = (b, i) => {
    b.T.box(i, i % 7, -i, 1, 2, 3, PAL.red);
    b.G.rect(i, 1, 0, 1, 1, PAL.glass, {});
    // (Wasser mit und ohne Strömung, abwechselnd: Was im Feld vom vorigen Bau übrig ist, fällt auf)
    for (const stroemt of [i % 2, 1 - (i % 2)]) b.W.box(i, 0, stroemt, 1, 1, 1, 0xffffff, stroemt ? { kind: 2, flow: [1, 2, 3, i] } : {});
  };
  const viele = new Bau();
  for (let i = 0; i < 400; i++) kiste(viele, i);
  const alle = zahlen(viele.done({ kind: 'probe' }));
  const einzeln = Array.from({ length: 400 }, (_, i) => {
    const b = new Bau();
    kiste(b, i);
    return zahlen(b.done({ kind: 'probe' }));
  });
  for (const [k, [feld, x]] of alle.entries()) {
    const soll = einzeln.flatMap((e) => [...e[k][1]]);
    ok(x.length === soll.length && x.every((v, i) => v === soll[i]), `400 Kisten in einem Bau, ${feld}: andere Zahlen als 400 einzelne`);
  }
  ok(alle.length === 14, `400 Kisten: ${alle.length} Felder statt 14 (${alle.map(([k]) => k)})`);
}

// --- 4. Fertig ist fertig --------------------------------------------------------------------------------------------
{
  const b = new Bau();
  b.T.box(0, 0, 0, 1, 1, 1, PAL.red);
  const g = b.done({ kind: 'probe' });
  const vorher = zahlen(g);
  let gemerkt = false;
  try {
    b.T.box(5, 5, 5, 1, 1, 1, PAL.red);
  } catch {
    gemerkt = true;
  }
  const c = new Bau();
  c.T.box(9, 9, 9, 2, 2, 2, PAL.red);
  ok(gemerkt, 'in einen fertigen Bau lässt sich weiter zeichnen, die Ecken landen im nächsten Baustein');
  ok(gleich(vorher, zahlen(g)), 'ein fertiger Baustein ändert sich mit dem nächsten');
}

// --- 5. Geteilte Ecken -----------------------------------------------------------------------------------------------
const ECKEN_JE_TEIL = 6000; // mehr darf ein Teil nicht durchsuchen (citycore.js ECKEN_RATE: 5.000, bis R84-A197 waren es 12.000)
let gross = 0;
{
  const neu = createCityKit(W); // (noch hat keiner seine Ecken geteilt)
  const wahl = namen.filter((name, i) => i % 9 === 0).map((name) => [name, neu.kitOf(name).geo(name)]);
  // die Zielbrunnen der Orte sind die größten Bausteine, allen voran das Mikrofon der SkylineTV-LIVE-Stadt
  for (const p of places.filter((q) => q.i % 60 === 0 || ['SkylineTV-LIVE-Stadt', 'Chicago', 'Zürich'].includes(q.key))) {
    const name = neu.fountains.ortsbrunnen(passOf(p), p.key);
    if (name) wahl.push([name, neu.fountains.geo(name)]);
  }
  for (const [name, g] of wahl) {
    for (const t of TEILE) {
      if (!g[t]) continue;
      const felder = Object.values(g[t].attributes).map((a) => [new Uint32Array(a.array.buffer, a.array.byteOffset, a.array.length), a.itemSize]);
      const n = g[t].attributes.position.count;
      const wert = (i) => felder.map(([u, k]) => u.subarray(i * k, i * k + k).join()).join('|');
      const gen = teilungRaten(g[t]);
      let teile = 1;
      let q = gen.next();
      for (; !q.done; q = gen.next()) teile++;
      const { uniq, ecke } = q.value;
      const erste = new Map();
      let falsch = ecke.length === n ? 0 : 1;
      for (let i = 0; i < n; i++) {
        const w = wert(i);
        if (!erste.has(w)) erste.set(w, i);
        if (uniq[ecke[i]] !== erste.get(w)) falsch++;
      }
      ok(!falsch && uniq.length === erste.size, `${name}, ${t}: ${falsch} von ${n} Ecken zeigen auf die falsche, behalten sind ${uniq.length} statt ${erste.size}`);
      ok(n / teile <= ECKEN_JE_TEIL, `${name}, ${t}: ${n} Ecken in nur ${teile} Teilen durchsucht`);
      if (n > 2 * ECKEN_JE_TEIL) gross++;
    }
  }
}
ok(gross > 1, `nur ${gross} große Netze durchsucht, ob das in Teilen geschieht, bleibt fast ungeprüft`);

console.log(`Sammler: ${namen.length} Bausteine mit ${ecken} Ecken, der größte Eimer ${hoechste}; ${checks} Prüfungen`);
if (fails) {
  console.error(`${fails} Fehler`);
  process.exit(1);
}
console.log('alles in Ordnung');
process.exit(0);
