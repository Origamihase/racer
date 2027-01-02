// #644: Im Januar blühte vor dem Mercateum in Königsbrunn die Kirsche.
// Ortskalender, fertige Formen und erneuter Besuch im selben Baukasten.
import * as THREE from 'three';
import { rechner } from './lib/glsl.mjs';
import assert from 'node:assert/strict';
import { installDom } from './lib/fakedom.mjs';
installDom();
const { W, weich, weichheit, STANDBILD, BUNTLAUB, RINDE } = await import('../src/curve.js');
const { Bau, lin } = await import('../src/world/kit/citycore.js');
const { KAHLHOLZ, ballTree } = await import('../src/world/kit/parts.js');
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

// Am Hang unter der Festung in Würzburg leuchteten die kahlen Bäume im Januar orange wie Korallen, und der Weinberg daneben war
// grün wie im Juli (Code-Audit 11, 2.1.2027). Kahles Holz hat an jedem Hang die Farbe der Bäume am Platz, von den Blättern bleibt
// im Januar nur das dunkle Grün der Fichten, und im Juli steht alles im Laub.
const ton = (g, art) => {
  const { color: c, cwForm: f } = g.fixed.attributes;
  const t = [0, 0, 0, 0];
  for (let i = 0; i < c.count; i++) if (weichheit(f.getX(i)) === art) {
    t[0]++;
    t[1] += c.getX(i);
    t[2] += c.getY(i);
    t[3] += c.getZ(i);
  }
  return { n: t[0], rot: t[1] / t[2], blau: t[3] / t[2] };
};
const holz = lin(KAHLHOLZ);
for (const [key, name] of [['Würzburg', 'festungMarienberg'], ['Heidelberg', 'heidelbergerSchloss'], ['Kassel', 'herkules']]) {
  const p = places.find(o => o.key === key);
  const [winter, sommer] = [tage[0], tage[2]].map(k => amOrt(name, p, k));
  for (const fern of [false, true]) {
    const wo = name + ' fern=' + fern;
    const [w, s] = [winter, sommer].map(k => k.geo(name, fern));
    const [rinde, blaetter] = [ton(w, RINDE), ton(w, 1)];
    assert.ok(rinde.n > 3000 && Math.abs(rinde.rot - holz[0] / holz[1]) < 0.05 && Math.abs(rinde.blau - holz[2] / holz[1]) < 0.05, wo + ': kahles Holz ' + JSON.stringify(rinde));
    assert.ok(!blaetter.n || blaetter.rot < 0.28, wo + ': im Januar noch Laub oder Reben ' + JSON.stringify(blaetter));
    assert.ok(ton(s, 1).n > 3 * blaetter.n && ton(s, 1).rot > 0.28 && ton(s, RINDE).n < rinde.n / 3, wo + ': im Juli nicht belaubt ' + JSON.stringify(ton(s, 1)));
  }
}

// An 13 Wahrzeichen hing im Januar noch das Laub vom Juli: am Schlossberg in Graz, an der Godesburg, über dem Rheinfall (Code-Audit 11,
// 2.1.2027). Wo die Buchen am 15. Januar kahl sind, trägt kein Wahrzeichen über 3 m noch Blätter, nah und fern. Gemessen wird die
// Form, die der Ort dann zeigt. Nadelbäume zählen nicht, ihr Grün ist dunkler. Was sonst das ganze Jahr grün bleibt, steht hier.
const immergruen = new Set(['mittelmeerDorf', 'zitadelle', 'platz-Èze', 'platz-Béziers', // (Pinien, Zypressen, Ölbäume, der Hang unter der Kathedrale)
  'goldenGate', 'skylineLetters', 'platz-Inglewood', // (Kalifornien mit seinen Palmen)
  'platz-Bielefeld', 'platz-Hagen', 'platz-Rattenberg', // (Efeu an der Mauer, Tannenzweige in den Fensterkästen)
  'platz-Haverslev', 'platz-Helgoland', 'platz-Dettelbach', 'platz-Neustadt-Glewe']); // (Wacholder, der Oberland-Rand und Sträucher)
const offen = new Set(['platz-Büsingen am Hochrhein', 'platz-Romanshorn']); // (zwei Bäume, die noch kahl werden sollen)
const belaubt = new Set();
const geprueft = new Set();
for (const ort of places) {
  if (!(laub(ort, tage[0])?.buche < 0.5)) continue;
  for (const { name } of landmarkFor(ort)) for (const fern of [false, true]) {
    const k = amOrt(name, ort, tage[0]);
    let g = k.geo(name, fern);
    if (g?.bepflanzt) g = k.geo(name, fern, true);
    if (!g || geprueft.has(g)) continue;
    geprueft.add(g);
    for (const netz of ['tint', 'fixed', 'gloss', 'light', 'roof']) {
      const { position: p, color: c, cwForm: f } = g[netz]?.attributes ?? {};
      for (let i = 0; f && i < f.count; i++) {
        const w = weichheit(f.getX(i));
        if ((w === 1 || w === BUNTLAUB) && p.getY(i) > 3 && c.getX(i) > 0.28 * c.getY(i)) belaubt.add(name);
      }
    }
  }
}
assert.ok(geprueft.size > 1000, 'nur ' + geprueft.size + ' Formen geprüft');
assert.deepEqual([...belaubt].filter((n) => !immergruen.has(n) && !offen.has(n)), [], 'grüne Bäume im Januar');
assert.deepEqual([...immergruen].filter((n) => !belaubt.has(n)), [], 'gehört nicht mehr auf die Liste der immergrünen');
// Der Hang unter den kahlen Bäumen wechselt dabei die Farbe. Er bleibt Wiese, auf Fels bliebe kein Schnee liegen.
for (const [key, name] of [['Bad Godesberg', 'platz-Bad Godesberg'], ['Bielefeld', 'platz-Bielefeld'], ['Bottrop', 'platz-Bottrop'],
  ['Singen (Hohentwiel)', 'platz-Singen (Hohentwiel)'], ['Thun', 'platz-Thun'], ['Graz', 'hinten-Graz']]) for (const fern of [false, true]) {
  const p = places.find(o => o.name === key);
  const [winter, sommer] = [tage[0], tage[2]].map(k => amOrt(name, p, k).geo(name, fern));
  const wo = name + ' fern=' + fern;
  assert.ok(ton(winter, RINDE).n > ton(sommer, RINDE).n && !gleich(winter, sommer, 'color'), wo + ': im Januar ohne Holz');
  assert.equal(ton(winter, 0).n, ton(sommer, 0).n, wo + ': Wiese als Fels gezeichnet');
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
