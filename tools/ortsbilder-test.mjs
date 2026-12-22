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
const FARO = [12.6, 11.2, 9.8, 8.4, 7, 5.6, 4.2]; // halbe Breite der sieben Ebenen, von unten nach oben
const UMRISSE = {
  // vier Beine mit Streben, ein Sitz, in der Lehne unten ein Riegel, darüber ein großes X und oben ein breites Brett
  Eschborn: { teil: bauwerke.riesenstuhl, hoch: 25, da: [[-6, 3], [6, 3], [0, 7.6], [0, 11.5], [0, 14.2], [0.1, 18.2], [-2.4, 19.8], [2.4, 19.8], [0, 23.5]], frei: [[0, 3], [0, 9.3], [0, 13], [0, 16.2], [0, 20.6], [-4.2, 18.3], [4.2, 18.3]] },
  // Das Haus steht auf dem Dach: oben die breite Bodenplatte, nach unten laufen die Dachflächen zusammen
  Bispingen: { teil: bauwerke.verruecktesHaus, hoch: 14, seite: true, da: [[-11.5, 12.2], [-1.6, 12.2], [-10.5, 9], [-7, 2]], frei: [[-10.5, 2], [-11, 4]] },
  // Zwischen den Figuren sieht man hindurch, darüber liegt die Kugel, darunter der Sockel in zwei Stufen
  Slubice: { teil: bauwerke.wikipediaDenkmal, hoch: 10.2, da: [[-0.9, 4], [0.9, 4], [0.1, 8.1], [-1.7, 8.3], [1.7, 8.3], [0.1, 1.5], [2.6, 0.8]], frei: [[0, 4], [-2.4, 5], [2.4, 5], [2.9, 2]] },
  // drei Schwerter mit Parierstange, jedes anders hoch, dazwischen Himmel
  Stavanger: { teil: bauwerke.schwerterImFels, hoch: 15.1, da: [[-6, 5], [-1.7, 5], [3.4, 5], [3.4, 14.6], [5.4, 11], [-1.7, 11.4], [-6, 9.9]], frei: [[-3.8, 5], [0.8, 5], [6.4, 5], [-1.7, 13], [-6, 12]] },
  // schmale Stufenpyramide, darauf die blaue Kugel, der Adler mit offenen Flügeln und rechts am Mast die Flagge
  Kissimmee: { teil: bauwerke.staatenDenkmal, hoch: 19.9, da: [[-2.6, 1.9], [2.6, 1.9], [0, 8], [0, 13.3], [-0.9, 16.2], [0.9, 16.2], [1.6, 18.6]], frei: [[-2.6, 8], [2.6, 8], [-1.4, 12.5], [1.4, 12.5], [0, 17.6], [-1.3, 18.6]], farben: [[0.1, 14.7, 'blau']] },
  // Die Boje läuft oben zusammen, daneben die niedrige Kabelhütte. Die Streifen von unten nach oben
  'Key West': { teil: bauwerke.suedlichsteBoje, hoch: 9.8, da: [[1.5, 9], [-1, 5], [3.8, 5], [-4.3, 1.9]], frei: [[-1.2, 8.7], [4, 8.7], [-2.2, 3], [-4.3, 4]], farben: [[2.9, 1.9, 'schwarz'], [2.9, 4.1, 'rot'], [2.9, 5.2, 'gelb'], [2.9, 6.5, 'schwarz'], [1.5, 8.9, 'rot']] },
  // Die Querarme steigen in sieben Ebenen an, vorn helle Tafeln neben dem dunklen Schlitz
  'Santo Domingo Este': { teil: bauwerke.faroAColon, hoch: 12.6, da: FARO.flatMap((x, i) => [-1, 1].map(s => [s * (x - 0.6), 0.8 + 1.6 * i])), frei: FARO.slice(1).flatMap((x, i) => [-1, 1].map(s => [s * (x + 0.7), 2.4 + 1.6 * i])), farben: [[-3.3, 6.6, 'hell'], [3.3, 6.6, 'hell'], [0.1, 5, 'schwarz']] },
  // breiter Bau, darüber die gewölbte Kuppel mit dunklem Glas, grüner Spitze und goldener Krone
  Zgorzelec: { teil: bauwerke.domKultury, hoch: 23.8, da: [[-9.5, 8], [9.5, 8], [-5, 14.4], [5, 14.4], [-4, 17.3], [4, 17.3]], frei: [[-5.6, 17.3], [5.6, 17.3], [-8, 15.3], [8, 15.3], [-2, 20.6], [2, 20.6]], farben: [[0.1, 17, 'schwarz'], [0.1, 20.5, 'gruen'], [0.1, 21.8, 'gelb']] },
};
/** Farbtöne der Bauwerke, gemessen an der Farbe der Ecken (linear, 0 bis 1). */
const TON = {
  schwarz: c => Math.max(...c) < 0.14,
  hell: c => Math.min(...c) > 0.6,
  rot: ([r, g, b]) => r > 3 * g && r > 3 * b,
  gelb: ([r, g, b]) => r > g && g > 3 * b && r < 3 * g,
  gruen: ([r, g, b]) => g > 3 * r && g > b,
  blau: ([r, g, b]) => b > 2 * g && b > 3 * r,
};

/** Dreiecke des Bauwerks in der Ansicht: je drei Ecken [quer, hoch, nach vorn] und die Farbe. */
function ansicht(geo, mitte, { teil, seite }) {
  const flaechen = [];
  for (const g of [geo.fixed, geo.gloss]) {
    const p = g?.attributes.position;
    const c = g?.attributes.color;
    for (let i = 0; i < (g?.index?.count ?? p?.count ?? 0); i += 3) {
      const ecken = [0, 1, 2].map(k => g.index?.getX(i + k) ?? i + k);
      const x = ecken.reduce((sum, k) => sum + p.getX(k), 0) / 3 - mitte;
      if (Math.abs(x) >= teil.w / 2 - 0.4) continue;
      flaechen.push(Object.assign(ecken.map(k => [seite ? p.getZ(k) : p.getX(k) - mitte, p.getY(k), p.getZ(k)]), { farbe: [c.getX(ecken[0]), c.getY(ecken[0]), c.getZ(ecken[0])] }));
    }
  }
  return flaechen;
}
const links = (p, q, x, y) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
/** Wie weit vorn das Dreieck an der Stelle (x, y) liegt, null: Es deckt sie nicht. */
function vorn([a, b, c], x, y) {
  const f = links(a, b, ...c);
  const teile = [links(b, c, x, y), links(c, a, x, y), links(a, b, x, y)];
  return Math.abs(f) > 1e-6 && teile.every(t => t * f > 0) ? (teile[0] * a[2] + teile[1] * b[2] + teile[2] * c[2]) / f : null;
}

for (const [ort, soll] of Object.entries(UMRISSE)) {
  for (const fern of [false, true]) {
    const wo = ort + (fern ? ' (fern)' : '');
    const flaechen = ansicht(city.landmarks.geo('platz-' + ort, fern), LANDMARK_DIMS['platz-' + ort].w / 2 - soll.teil.w / 2, soll);
    const etwas = ([x, y]) => flaechen.some(f => vorn(f, x, y) !== null);
    assert.deepEqual(soll.da.filter(p => !etwas(p)), [], wo + ': Hier fehlt etwas vom Bauwerk');
    assert.deepEqual(soll.frei.filter(etwas), [], wo + ': Hier müsste man hindurch oder vorbei sehen');
    for (const [x, y, ton] of soll.farben ?? []) {
      const da = flaechen.map(f => ({ z: vorn(f, x, y), farbe: f.farbe })).filter(f => f.z !== null).sort((f, g) => g.z - f.z);
      assert.ok(da.length && TON[ton](da[0].farbe), `${wo}: Bei ${x}/${y} müsste es ${ton} sein, dort ist ${da.length ? da[0].farbe.map(v => v.toFixed(2)) : 'nichts'}`);
    }
    const hoch = Math.max(...flaechen.flat().map(([, y]) => y));
    assert.ok(Math.abs(hoch - soll.hoch) < 0.4, `${wo}: ${hoch.toFixed(1)} m hoch statt ${soll.hoch} m`);
  }
}
console.log(Object.keys(UMRISSE).length + ' echte Bauwerke mit ihrem Umriss, nah und fern');
