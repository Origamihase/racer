// #644: Im Januar blühte vor dem Mercateum in Königsbrunn die Kirsche.
// Ortskalender, fertige Formen und erneuter Besuch im selben Baukasten.
import * as THREE from 'three';
import { rechner } from './lib/glsl.mjs';
import assert from 'node:assert/strict';
import { installDom } from './lib/fakedom.mjs';
installDom();
const { W, weich, weichheit, STANDBILD, BUNTLAUB } = await import('../src/curve.js');
const { Bau } = await import('../src/world/kit/citycore.js');
const { ballTree } = await import('../src/world/kit/parts.js');
const { baum } = await import('../src/world/kit/ortsbild-bau.js');
const { places } = await import('../src/map/graph.js');
const { loadLandscape } = await import('../src/map/landscape.js');
const { kalender } = await import('../src/world/jahreszeit.js');
const { Towns } = await import('../src/world/xxl/towns.js');
const { createLandmarkKit, landmarkFor, ortsWahrzeichen } = await import('../src/world/kit/landmarks.js');
await loadLandscape();
const tag = (m, d) => kalender(+new Date(2026, m - 1, d, 12));
const tage = [tag(1, 15), tag(4, 28), tag(7, 15), tag(10, 22)];
const laub = (ort, wann) => Towns.prototype.laubAmOrt.call({ kalender: wann }, ort);
const gemeinsam = createLandmarkKit(W);
const amOrt = (name, p, k) => ortsWahrzeichen(W, gemeinsam, name, p, laub(p, k));
const werte = (g, art) => g.fixed.attributes[art].array;
const gleich = (a, b, art) => {
  const bytes = g => {
    const t = werte(g, art);
    return Buffer.from(t.buffer, t.byteOffset, t.byteLength);
  };
  return bytes(a).equals(bytes(b));
};

// Jeder Ort der Karte an allen vier Tagen. Den Kalender auch in der
// Fernfassung prüfen. Am Mühlenmuseum stehen dort noch zwei der drei Bäume.
const kugel = new Set(['Gifhorn', 'Paris', 'Tokio', 'Amsterdam', 'Dinxperlo', 'Wien',
  'Innsbruck', 'Barcelona', 'Lissabon', 'Stockholm', 'Jerewan']);
const gewechselt = new Set();
let paare = 0;
for (const ort of places) for (const { name } of landmarkFor(ort)) {
  const kits = tage.map(k => amOrt(name, ort, k));
  if (name === 'zitadelle') assert.ok(kits.every(k => k === gemeinsam), 'Ölbäume in Amman');
  const klein = /^(platz|hinten)-/.test(name);
  if (!klein && !kugel.has(ort.key)) continue;
  if (kits.every(k => k === gemeinsam)) continue;
  assert.equal(kits[2], gemeinsam, name + ' im Juli');
  for (const fern of [false, true]) {
    const formen = kits.map(k => k.geo(name, fern));
    const [winter, , sommer] = formen;
    for (const g of formen) {
      for (const mass of ['w', 'd', 'h']) assert.equal(g.info[mass], sommer.info[mass], name);
      assert.ok(werte(g, 'position').every(Number.isFinite), name);
    }
    const hatBaum = !fern || klein || name === 'muehlenmuseum';
    assert.equal(!gleich(winter, sommer, 'position'), hatBaum, name + ' fern=' + fern);
    if (!hatBaum) continue;
    gewechselt.add(ort.key);
    paare++;
  }
}
for (const ort of [...kugel, 'Königsbrunn', 'Bad Salzig', 'Bonn', 'Bayreuth', 'Witzenhausen', 'Warder', 'Norderstedt', 'Illertissen',
  'Lahnau', 'Langgöns', 'Lügde', 'Mogendorf', 'Monheim', 'Mülheim an der Ruhr', 'Neustadt-Glewe', 'Bad Homburg vor der Höhe', 'Elend',
  'Elmshorn', 'Gründau', 'Schlüchtern', 'Schneverdingen', 'Wächtersbach']) {
  assert.ok(gewechselt.has(ort), ort + ' fehlt der Blattfall');
}

for (const [key, name] of [['Königsbrunn', 'platz-Königsbrunn'], ['Bonn', 'hinten-Bonn'], ['Warder', 'platz-Warder']]) {
  const p = places.find(o => o.key === key);
  const april = laub(p, tage[1]);
  assert.ok(april.bluete > 0, key);
  if (key === 'Königsbrunn') assert.ok(april.obst < 0.5);
  for (const fern of [false, true]) {
    const [kahl, blume, gruen, bunt, wieder] = [...tage, tage[0]].map(k => amOrt(name, p, k).geo(name, fern));
    assert.ok(gleich(kahl, wieder, 'position') && gleich(kahl, wieder, 'color'), key);
    assert.ok(!gleich(blume, gruen, 'color') && !gleich(bunt, gruen, 'color'), key);
    if (key !== 'Warder') assert.ok(gleich(blume, gruen, 'position'), key);
  }
}

// Auch bei einer gemischten Zeile darf die Tanne nicht mit der Linde kahl werden.
// Die Farben am oberen Teil der fertigen Krone messen, ohne den Stamm darunter.
const krone = (art, wann) => {
  const b = new Bau();
  b.ortslaub = laub(places.find(p => p.key === 'Königsbrunn'), wann);
  const t = baum(art, 10);
  t.bau(b);
  const { position: p, color: c } = b.done(t).fixed.attributes;
  const rgb = [0, 0, 0];
  for (let i = 0; i < p.count; i++) if (p.getY(i) >= 6) {
    rgb[0] += c.getX(i);
    rgb[1] += c.getY(i);
    rgb[2] += c.getZ(i);
  }
  return rgb;
};
for (const art of ['kirsch', 'obst', 'linde']) {
  const [, [r, g, b], [rot, gruen], [kupfer, gelb]] = tage.map(k => krone(art, k));
  assert.ok(gruen > rot && kupfer > gelb, art);
  if (art === 'kirsch') assert.ok(r > b && b > g, 'rosa Kirsche');
  if (art === 'obst') assert.ok(r > b && b > g && g > r * 0.8, 'helle Obstblüte mit etwas Rosa');
}
for (const art of ['tanne', 'palme']) for (const k of tage) assert.deepEqual(krone(art, k), krone(art, tage[2]), art);

// Das echte Material auswerten. Nur der dritte Kanal trägt Blätter. Bei gleicher
// Kronenform blieb er früher für Rosa und Kupfer im Shader unbenutzt.
const material = weich(W.lambert({ vertexColors: true }));
const shader = { ...THREE.ShaderLib.lambert, uniforms: {} };
material.onBeforeCompile(shader, null);
const text = shader.fragmentShader;
const muster = rechner(`float k() { ${text.slice(text.indexOf('vec3 cwFlaeche = '), text.indexOf('vec3 cwNatur = '))} return maserung; }`, 'k');
const blatt = (form, farbe) => muster({
  vCw: [form, 0, 1], diffuseColor: farbe, vCwOrt: [1, 2, 3], uCloudTex: () => [0.5, 0.5, 1, 0.5],
  dFdx: () => [1, 0, 0], dFdy: () => [0, 1, 0],
});
for (const lod of [0, 1]) for (const art of ['kirsch', 'obst', 'linde', 'kugel']) {
  for (const k of tage) {
    const b = new Bau({ lod });
    const l = b.ortslaub = laub(places.find(p => p.key === 'Königsbrunn'), k);
    if (art === 'kugel') ballTree(b, 0, 0, -4, 3.25, 10);
    else baum(art, 10).bau(b);
    const { color, cwForm } = b.done({}).fixed.attributes;
    const formen = new Map();
    for (let i = 0; i < cwForm.count; i++) {
      const w = weichheit(cwForm.getX(i));
      if (!formen.has(w)) formen.set(w, [color.getX(i), color.getY(i), color.getZ(i)]);
    }
    const obst = art === 'kirsch' || art === 'obst';
    const gruen = (obst ? l.obst : l.buche) >= 0.5;
    const bluete = obst && l.bluete > 0;
    const bunt = (obst ? l.obstBunt : l.bunt) >= 0.5;
    const wo = art + ' am Testtag ' + tage.indexOf(k) + ', Stufe ' + lod;
    const kronen = [...formen].filter(([w, c]) => blatt(w, c) > 0.49);
    assert.deepEqual(kronen.map(([w]) => w), bluete || gruen ? [bluete || bunt ? BUNTLAUB : 1] : [], wo);
    for (const [, c] of kronen) assert.equal(blatt(STANDBILD, c), 0, wo);
  }
}
material.dispose();

// Die einzelnen Mühlenflügel gehören zum selben Bausatz wie die Bäume.
const gifhorn = places.find(p => p.key === 'Gifhorn');
for (const far of [false, true]) {
  const gruppe = amOrt('muehlenmuseum', gifhorn, tage[0]).build('muehlenmuseum', { far });
  gruppe.userData.update(0.5);
  gruppe.userData.unref();
}
const funchal = places.find(p => p.key === 'Funchal');
for (const k of tage) assert.equal(amOrt('platz-Funchal', funchal, k), gemeinsam);
const kap = places.find(p => p.key === 'Kapstadt');
assert.equal(laub(kap, tage[0]).buche, 1);
assert.equal(laub(kap, tage[2]).buche, 0);
console.log(gewechselt.size, 'Orte mit Blattfall,', paare, 'Paare. Blüte, Laub, Herbst und Wiederkehr geprüft.');
