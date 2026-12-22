// Je Ort der Karte muss ein eigenes, tatsächlich gesetztes Wahrzeichen aus der
// Häuserzeile oder der Skyline zu sehen sein. Den Namen oder die Farbe zu ändern
// reicht nicht. Wir vergleichen die Positionen der Eckpunkte beider Detailstufen.
// Die echten Bauwerke aus ortsbild-bauwerke.js müssen dazu ihren Umriss behalten.
// node tools/ortsbilder-test.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { installDom } from './lib/fakedom.mjs';

installDom();
const { places, townLen } = await import('../src/map/graph.js');
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { LANDMARK_DIMS } = await import('../src/world/kit/landmark-dims.js');
const bauwerke = await import('../src/world/kit/ortsbild-bauwerke.js');
const city = createCityKit(W);

function form(name, fern) {
  const geo = city.landmarks.geo(name, fern);
  const hash = createHash('sha256');
  assert.ok(geo.fixed?.attributes.position.count, name + ' ohne Baukörper');
  for (const k of ['fixed', 'gloss', 'water', 'light']) {
    if (geo[k]) hash.update(geo[k].attributes.position.array);
  }
  return hash.digest('hex');
}

const plaene = new Map();
for (const ort of places) {
  const len = townLen(ort.pop);
  const plan = townPlan(city, { kind: 'stadt', place: ort.i, s0: 0, s1: len, spotS: Math.round(len * 0.6) });
  const namen = new Set(plan.layout.landmarks.map(m => m.name));
  const auswahl = city.landmarkFor(ort);
  assert.ok(auswahl.filter(m => m.slot === 'square').length <= 1, ort.key + ' belegt den Platz doppelt');
  for (const m of auswahl) {
    if (m.slot === 'square' || m.slot === 'skyline') assert.ok(namen.has(m.name), ort.key + ' fehlt ' + m.name);
  }
  plaene.set(ort.key, namen);
}

for (const fern of [false, true]) {
  const orteJeForm = new Map();
  const formen = new Map();
  for (const [ort, namen] of plaene) {
    for (const name of namen) {
      if (!formen.has(name)) formen.set(name, form(name, fern));
      const id = formen.get(name);
      if (!orteJeForm.has(id)) orteJeForm.set(id, new Set());
      orteJeForm.get(id).add(ort);
    }
  }
  const ohne = [];
  for (const [ort, namen] of plaene) {
    if (![...namen].some(name => orteJeForm.get(formen.get(name)).size === 1)) ohne.push(ort);
  }
  assert.deepEqual(ohne, [], 'Kein eigenes Wahrzeichen ' + (fern ? 'in der Ferne' : 'aus der Nähe') + ' in ' + ohne.join(', '));
  console.log(plaene.size + ' Ortspläne mit eigener ' + (fern ? 'Fernform' : 'Nahform'));
}

// Der Umriss macht ein Bauwerk erkennbar. Punkte [x, y] von vorn, x ab seiner Mitte, y ab dem Boden, oder von der Seite,
// dann x ab der Vorderkante. da: Hier ist etwas davon zu sehen, frei: Hier sieht man hindurch oder daran vorbei. Es steht am
// rechten Rand des Platzes, denn von dort kommt der Wagen. hoch: echte Höhe oder gewähltes Spielmaß.
const UMRISSE = {
  // vier Beine mit Streben, ein Sitz und drei Bretter in der Lehne
  Eschborn: { teil: bauwerke.riesenstuhl, hoch: 25, da: [[-6, 3], [6, 3], [0, 12.2], [0, 16], [0, 19.4], [0, 23]], frei: [[0, 3], [0, 8.6], [0, 14], [0, 17.9], [0, 21.2]] },
  // Das Haus steht auf dem Dach: oben die breite Bodenplatte, nach unten laufen die Dachflächen zusammen
  Bispingen: { teil: bauwerke.verruecktesHaus, hoch: 14, seite: true, da: [[-11.5, 12.2], [-1.6, 12.2], [-10.5, 9], [-7, 2]], frei: [[-10.5, 2], [-11, 4]] },
  // Zwischen den Figuren sieht man hindurch, darüber liegt die Kugel
  Slubice: { teil: bauwerke.wikipediaDenkmal, hoch: 10.2, da: [[-0.9, 4], [0.9, 4], [0.1, 8.1], [-1.7, 8.3], [1.7, 8.3], [0, 1.5]], frei: [[0, 4], [-2.4, 5], [2.4, 5]] },
  // drei Schwerter mit Parierstange, jedes anders hoch, dazwischen Himmel
  Stavanger: { teil: bauwerke.schwerterImFels, hoch: 15.1, da: [[-6, 5], [-1.7, 5], [3.4, 5], [3.4, 14.6], [5.4, 11], [-1.7, 11.4], [-6, 9.9]], frei: [[-3.8, 5], [0.8, 5], [6.4, 5], [-1.7, 13], [-6, 12]] },
};

/** Dreiecke des Bauwerks in der Ansicht: je drei Ecken [quer, hoch]. */
function ansicht(geo, mitte, { teil, seite }) {
  const flaechen = [];
  for (const g of [geo.fixed, geo.gloss]) {
    const p = g?.attributes.position;
    for (let i = 0; i < (g?.index?.count ?? p?.count ?? 0); i += 3) {
      const ecken = [0, 1, 2].map(k => g.index?.getX(i + k) ?? i + k);
      const x = ecken.reduce((sum, k) => sum + p.getX(k), 0) / 3 - mitte;
      if (Math.abs(x) < teil.w / 2 - 0.4) flaechen.push(ecken.map(k => [seite ? p.getZ(k) : p.getX(k) - mitte, p.getY(k)]));
    }
  }
  return flaechen;
}
const links = (p, q, x, y) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
const deckt = ([a, b, c], x, y) => {
  const f = links(a, b, ...c);
  return Math.abs(f) > 1e-6 && [[a, b], [b, c], [c, a]].every(([p, q]) => links(p, q, x, y) * f > 0);
};

for (const [ort, soll] of Object.entries(UMRISSE)) {
  for (const fern of [false, true]) {
    const wo = ort + (fern ? ' (fern)' : '');
    const flaechen = ansicht(city.landmarks.geo('platz-' + ort, fern), LANDMARK_DIMS['platz-' + ort].w / 2 - soll.teil.w / 2, soll);
    const etwas = ([x, y]) => flaechen.some(f => deckt(f, x, y));
    assert.deepEqual(soll.da.filter(p => !etwas(p)), [], wo + ': Hier fehlt etwas vom Bauwerk');
    assert.deepEqual(soll.frei.filter(etwas), [], wo + ': Hier müsste man hindurch oder vorbei sehen');
    const hoch = Math.max(...flaechen.flat().map(([, y]) => y));
    assert.ok(Math.abs(hoch - soll.hoch) < 0.4, `${wo}: ${hoch.toFixed(1)} m hoch statt ${soll.hoch} m`);
  }
}
console.log(Object.keys(UMRISSE).length + ' echte Bauwerke mit ihrem Umriss, nah und fern');
