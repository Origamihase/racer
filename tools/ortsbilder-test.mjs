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
const kirchen = await import('../src/world/kit/ortsbild-kirchen.js');
const gross = await import('../src/world/kit/ortsbild-grossstadt.js');
const plaetze = await import('../src/world/kit/ortsbild-plaetze.js');
const schau = await import('../src/world/kit/ortsbild-schauseiten.js');
const giebel = await import('../src/world/kit/ortsbild-giebel.js');
const fronten = await import('../src/world/kit/ortsbild-fronten.js');
const gotik = await import('../src/world/kit/ortsbild-gotik.js');
const renaissance = await import('../src/world/kit/ortsbild-renaissance.js');
const terrassen = await import('../src/world/kit/ortsbild-terrassen.js');
const metropolen = await import('../src/world/kit/ortsbild-metropolen.js');
const mauern = await import('../src/world/kit/ortsbild-mauern.js');
const altstaedte = await import('../src/world/kit/ortsbild-altstaedte.js');
const hanse = await import('../src/world/kit/ortsbild-hanse.js');
const schloss = await import('../src/world/kit/ortsbild-schloss.js');
const alban = await import('../src/world/kit/ortsbild-alban.js');
const bonn = await import('../src/world/kit/ortsbild-bonn.js');
const muenster = await import('../src/world/kit/ortsbild-muenster.js');
const bocholt = await import('../src/world/kit/ortsbild-bocholt.js');
const montpellier = await import('../src/world/kit/ortsbild-montpellier.js');
const caorle = await import('../src/world/kit/ortsbild-caorle.js');
const valencia = await import('../src/world/kit/ortsbild-valencia.js');
const bamberg = await import('../src/world/kit/ortsbild-bamberg.js');
const ludwigsburg = await import('../src/world/kit/ortsbild-ludwigsburg.js');
const longchamp = await import('../src/world/kit/ortsbild-longchamp.js');
const { arch } = await import('../src/world/kit/haus-bau.js');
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
const verstellt = []; // Marktstände, die vor einem bekannten Bauwerk stehen
for (const ort of places) {
  const len = townLen(ort.pop);
  const plan = townPlan(city, { kind: 'stadt', place: ort.i, s0: 0, s1: len, spotS: Math.round(len * 0.6) });
  const bild = plan.items.find(it => it.name === 'platz-' + ort.key);
  // (rechts am Platz heißt: am Anfang, denn die Straße führt in Richtung −z daran vorbei)
  if (bild && city.landmarkFor(ort).some(m => m.frei)) verstellt.push(...plan.items.filter(it => it.name.startsWith('stall') && it.z - bild.z > -4 && it.z - bild.z < 24).map(it => ort.key + ': ' + it.name));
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
  // Die Kugel ist rund, unten breit abgeschnitten und überall hell wie Pergament, das Meer wie die Länder
  Königsbrunn: { teil: bauwerke.mercateum, hoch: 10.4, da: [[0.1, 9.8], [-5.2, 5.5], [5.2, 5.5], [-4.6, 2.2], [4.6, 2.2]], frei: [[-4.7, 9.4], [4.7, 9.4], [-6.2, 3.4], [6.2, 3.4]], farben: [[0.8, 4.5, 'beige'], [-3.5, 7, 'beige'], [-5, 4, 'beige'], [3.2, 8.2, 'beige']] },
  // Über dem Unterbau vier runde Ecktürme, dazwischen das Achteck mit weißen Blenden, dann Haube, Laterne, Haube, Laterne, Spitze
  Greifswald: { teil: kirchen.domGreifswald, hoch: 43.4, da: [[4.5, 19], [12.9, 19], [8.6, 25], [8.6, 30], [8.6, 35], [8.75, 39.4], [-4, 14.5], [-12.9, 18.2]], frei: [[4.4, 25], [13, 25], [6.4, 32.8], [11, 32.8], [7.2, 37.4], [10.2, 37.4], [-4, 16.6]], farben: [[7.1, 15, 'hell'], [8.6, 15, 'schwarz'], [10.3, 15, 'hell'], [8.02, 19.5, 'hell'], [9.38, 19.5, 'hell'], [8.02, 25, 'schwarz'], [8.6, 30, 'schwarz'], [8.75, 39.4, 'gruen'], [-4, 13.5, 'graugruen'], [-4, 7, 'rot'], [6.6, 18, 'rot']] },
  // Schaft und Helm sind schlank, am Fuß des Helms steht der Kranz aus Giebeln mit den schwarzen Uhren
  Buxtehude: { teil: kirchen.petriBuxtehude, hoch: 43.3, da: [[7.5, 38], [7.5, 30], [4.9, 20], [10.3, 20], [4.4, 12], [10.8, 12], [-3, 13.4], [-11, 8]], frei: [[5.4, 34], [9.8, 34], [4, 20], [11.2, 20], [-3, 15.4], [-11.9, 8]], farben: [[7.5, 33, 'graugruen'], [7.5, 22.85, 'schwarz'], [7.3, 25, 'rot'], [5, 10, 'rot'], [-3, 13, 'rot'], [-3, 6.6, 'rot']] },
  // Der hohe Turm trägt über der Uhr vier Ecktürmchen und den Helm, hinten stehen die beiden niedrigen Türme am Chor
  Lampertheim: { teil: kirchen.domLampertheim, hoch: 32.3, da: [[0.1, 29], [-2.7, 21.4], [2.7, 21.4], [-6.7, 16], [6.7, 16], [-5, 8], [5, 8]], frei: [[-4.4, 17], [4.4, 17], [-2.1, 25.5], [2.1, 25.5], [-7.9, 15.5], [7.9, 15.5]], farben: [[0.1, 10.2, 'schwarz'], [-0.4, 15, 'schwarz'], [0.1, 26, 'rot'], [-5, 9.5, 'rot'], [-2.5, 14, 'rot']] },
  // Lange Mauer mit dem Abwurferker über der Pforte, links Flügel und Fachwerkhaus, rechts der kleine Turm mit Kreuzen und Zeltdach
  Wüstenrot: { teil: bauwerke.burgMaienfels, hoch: 17.7, da: [[10, 16], [10, 11], [10, 5], [-1, 6.5], [6.4, 6.5], [3.4, 7.8], [-9.5, 7], [-6, 15.5]], frei: [[1.8, 9], [6, 9], [3.4, 10], [13.8, 14], [-13.6, 9.5]], farben: [[8.35, 12.2, 'beige'], [8.35, 11.15, 'schwarz'], [10, 14.5, 'rot'], [0, 6.3, 'beige'], [10, 5, 'beige'], [-9.5, 7, 'rot'], [-6, 16, 'rot']] },
  // Offenes Gerüst: In jedem der sechs Geschosse sieht man die beiden Treppenläufe und daneben hindurch
  Malente: { teil: bauwerke.holzbergturm, hoch: 30.1, da: [[0.1, 29.3], [3.7, 28.9], [-3.7, 28.9], [0.1, 25.5], ...[0, 1, 2, 3, 4, 5].flatMap(k => [1.2, 3.3].map(y => [0.1, 4.2 * k + y]))], frei: [[1, 27.7], [-1, 27.7], [4.2, 27], ...[0, 1, 2, 3, 4, 5].flatMap(k => [[-2.1, 4.2 * k + 2.4], [2.1, 4.2 * k + 4.2], [3.6, 4.2 * k + 2.4]])], farben: [[0.1, 28.9, 'grau']] },
  // drei steile Giebel hintereinander, im vorderen drei weiße Blenden, ganz hinten der kleine dunkle Dachreiter
  Dassow: { teil: kirchen.nikolaiDassow, hoch: 21.7, da: [[0.1, 17.6], [-3.3, 12.4], [3.3, 12.4], [-4.9, 6.4], [4.9, 6.4], [0.1, 20.6]], frei: [[-4.6, 12], [4.6, 12], [-1.6, 18.6], [1.6, 18.6]], farben: [[-1.35, 8.5, 'hell'], [0.1, 9, 'hell'], [1.35, 8.5, 'hell'], [2.8, 5, 'rot'], [-4.7, 4, 'beige'], [0.1, 19.2, 'schwarz']] },
  // rotes Satteldach, am Ende der gedrungene Turm mit dunklem Aufsatz und Spitze
  Birx: { teil: kirchen.lutherBirx, hoch: 16.3, da: [[-6, 9], [2, 9], [3.4, 8.6], [7.6, 8.6], [5.4, 13.6], [7.3, 11.3]], frei: [[-2, 10.8], [2.2, 11], [8.6, 10], [4, 13.6], [7, 13.6]], farben: [[-2, 8, 'rot'], [5.4, 12.5, 'schwarz'], [7, 4, 'beige'], [2.9, 4, 'beige'], [5.4, 8.4, 'beige']] },
  // Von Norden: links die Apsis, je zwei Türme an Chor und Westbau, dazwischen Himmel über dem Langhaus. Die Kuppel der Vierung
  // ist aus Kupfer, die über dem Westbau aus Stein, und der Westbau trägt gelbe und rote Lagen
  Speyer: { teil: kirchen.domSpeyer, hoch: 32.4, da: [[-14.6, 25], [-14.6, 30], [12.95, 24], [12.95, 27.8], [-8.85, 16.5], [-8.85, 22.5], [-20.7, 5], [3, 14.5], [18.1, 14], [18.1, 20.3]], frei: [[3, 17], [8.5, 20], [-11.9, 22], [-17.4, 18], [-21.4, 11], [15.3, 21], [21.4, 17]], farben: [[-14.6, 29, 'graugruen'], [12.95, 27, 'graugruen'], [-8.85, 21, 'graugruen'], [3, 14.5, 'graugruen'], [18.1, 20.3, 'sandgelb'], [-14.6, 12.7, 'sandrot'], [-8.1, 5.9, 'sandrot'], [16.3, 5.5, 'sandgelb']], nah: [[16.3, 6.05, 'sandrot']] },
  // Links der hohe Turm mit Uhr und Glockenspiel, rechts der Schaugiebel zwischen zwei dunklen Türmchen, ganz links der Eckturm.
  // Rechts vom Turm liegt der First weit darunter
  München: { teil: gross.rathausMuenchen, hoch: 39.4, da: [[-10.75, 37], [-10.75, 31.5], [-10.75, 27], [-12.5, 23], [-9, 23], [-13.1, 17], [-8.4, 17], [-22.1, 16.5], [-0.2, 14.3], [3, 13.3], [11.55, 15.5], [7.35, 15], [15.75, 15], [23.05, 13.5]], frei: [[-13.4, 24], [-8.1, 24], [-12.7, 31], [-8.8, 31], [-19, 15.5], [3, 15.5], [9.5, 17], [13.6, 17], [19, 15.5]], farben: [[-10.75, 12.65, 'graugruen'], [-10.7, 23.8, 'blau'], [2.6, 7.35, 'beige'], [19.5, 9.3, 'sandrot'], [3.7, 9.3, 'sandrot'], [-19.4, 9.3, 'beige'], [7.35, 14, 'schwarz'], [13.2, 12.4, 'sandgelb']] },
  // Staffelgiebel mit dem schlanken Türmchen und der grünen Haube, davor der rote Michaelschor mit Uhr und Kaiser über der Vorhalle
  Nürnberg: { teil: gross.frauenkircheNuernberg, hoch: 39.8, da: [[0, 37.2], [0, 35], [1.4, 31.5], [-1.4, 31.5], [5.5, 21.5], [-5.5, 21.5], [9.9, 18.3], [-9.9, 18.3], [12.4, 8], [-12.4, 8], [6.35, 12]], frei: [[2.4, 34], [-2.4, 34], [6.7, 25], [-6.7, 25], [10.9, 20.5], [-10.9, 20.5], [13.2, 13.5], [-13.2, 13.5]], farben: [[0.3, 37.2, 'graugruen'], [2.6, 20.6, 'weinrot'], [0.75, 22.8, 'blaugrau'], [0, 19.95, 'gelb'], [6.35, 12, 'rot'], [9.8, 15.5, 'beige'], [0.1, 13, 'blaugrau']] },
  // Der Block kragt oben am weitesten aus, darunter die Glaswand mit schrägen Kanten, daneben je zwei weiße Stützen und die flachen Anbauten
  Leipzig: { teil: gross.gewandhausLeipzig, hoch: 19.2, da: [[0.5, 18], [-17, 16], [17, 16], [-17.9, 12], [17.9, 12], [16.6, 6], [-16.6, 6], [21, 5.5], [-21, 5.5]], frei: [[-19, 12], [19, 12], [22.5, 7.5], [-22.5, 7.5], [-18.4, 18], [18.4, 18]], farben: [[0.5, 16, 'sandgelb'], [16.7, 6, 'beige'], [-16.7, 6, 'beige'], [16.1, 1.2, 'rot'], [2.46, 5, 'braun'], [0.5, 12.8, 'beige'], [2.46, 16, 'beige']] },
  // Links die schlanke Nadel über Uhr und Giebel, daneben das gewalmte Querhaus, rechts das Langhaus mit dem niedrigeren Seitenschiff
  Zürich: { teil: plaetze.fraumuensterZuerich, hoch: 40.1, da: [[-12.4, 36], [-12.4, 30], [-14.2, 22.4], [-10.6, 22.4], [-14.4, 12], [-10.4, 16], [-6.25, 13], [7.3, 12.5], [7.3, 8.3], [16.6, 7.8], [-16, 4]], frei: [[-14, 27], [-10.8, 27], [-15.3, 14], [-9.3, 13.4], [-6.25, 15.2], [7.3, 14.6], [17.5, 12], [17.6, 6]], farben: [[-12.4, 30, 'gruen'], [-12.1, 20.39, 'schwarz'], [-13.6, 11, 'beige'], [7.3, 12, 'braun'], [3, 6.2, 'braun'], [-9, 8, 'beige']] },
  // Rechts der runde Turm mit Achteck und roter Laube, links dahinter der gedrehte Helm zwischen vier Ecktürmchen, davor niedrige Häuser
  Düsseldorf: { teil: plaetze.schlossturmDuesseldorf, hoch: 37.6, da: [[9.4, 21.4], [5.6, 18], [13.2, 18], [5.4, 7], [13.4, 7], [12.5, 2], [-7.7, 34], [-7.6, 27], [-10, 14], [-5.3, 14], [-9.95, 22], [-5.45, 22], [-13.4, 5.6], [-0.5, 8.6]], frei: [[4, 12], [14.8, 12], [-10.4, 27], [-5, 27], [3.6, 9], [-13, 9], [6, 21.6], [12.8, 21.6]], farben: [[9.4, 10.4, 'beige'], [9.4, 13.4, 'beige'], [9.4, 15.12, 'sandrot'], [10.1, 19.22, 'sandrot'], [-7.6, 27, 'schwarz'], [-7.7, 14.6, 'braun'], [-13.45, 5.2, 'rot'], [1.8, 8.4, 'graugruen']] },
  // Säule an Säule trägt das Gebälk, darauf stehen die Heiligen vor dem Himmel, rechts das Wappen, links dahinter der Palast
  Vatikanstadt: { teil: plaetze.kolonnadenVatikan, hoch: 20.4, da: [[-11.5, 18], [-19.5, 16], [-3.2, 16], [0.04, 11.4], [2.68, 11.4], [5.29, 11.4], [12.37, 12.6], [20.24, 11.4], [0.04, 5], [20.24, 5], [0.6, 8.6]], frei: [[1.36, 11], [4, 11], [18.9, 11.2], [-1.3, 16], [6, 15], [12.37, 15], [21.6, 5]], farben: [[-11.5, 15.62, 'hell'], [-11.5, 11.7, 'beige'], [-11.5, 18.5, 'sandgelb'], [0.04, 5, 'beige']] },
  // Breiter Bau mit rotem Walmdach, davor der Tempel: helle Säulen vor dunklen Türen, auf dem Giebel der Dichter zwischen zwei Musen
  Lissabon: { teil: schau.theaterLissabon, hoch: 15.1, da: [[0.1, 14.1], [-9, 14.4], [9, 14.4], [-19.6, 11], [19.6, 11], [-15, 12.6], [15, 12.6]], frei: [[-17.5, 14], [17.5, 14], [-20.9, 4], [20.9, 4], [-12, 15], [12, 15]], farben: [[-12, 13.2, 'rot'], [1.15, 4.6, 'hell'], [3.35, 4.6, 'hell'], [2.2, 2.2, 'schwarz'], [0.1, 9.6, 'beige'], [-14.62, 5.5, 'hell'], [0.1, 13.6, 'hell']] },
  // Rechts der hohe Turm mit Zifferblatt und kupferner Haube, links der geschweifte Giebel, dahinter der grüne Dachreiter
  Wuppertal: { teil: schau.rathausElberfeld, hoch: 42, da: [[9.1, 41], [9.1, 37.3], [9.1, 34.2], [7.6, 28.2], [10.6, 28.2], [6.5, 20], [11.7, 20], [-11.7, 18.5], [-10.4, 24], [-2, 15.5], [4.33, 15.5], [-14.6, 8], [14.6, 8]], frei: [[6.4, 31.5], [11.8, 31.5], [5.6, 20], [12.6, 20], [-13.6, 17.4], [-8.2, 19.6], [-11.7, 23], [0.5, 19], [15.6, 5], [7.9, 35.4], [10.3, 35.4]], farben: [[8.6, 26.4, 'hell'], [9.1, 29.4, 'braun'], [-10.4, 21.2, 'graugruen'], [6.9, 14.5, 'schwarz'], [-2.2, 14.8, 'braun'], [-3.82, 8, 'sandgelb'], [-6.2, 8.5, 'blaugrau'], [9.4, 1.2, 'schwarz']] },
  // Staffelgiebel mit sieben Stufen und der Spitze obendrauf, links über die Gasse die Lauben, rechts das Haus mit den grünen Läden und dem Schornstein
  'Freiburg im Breisgau': { teil: giebel.kornhausFreiburg, hoch: 23.2, da: [[0.45, 22.8], [0.5, 20.5], [5.7, 14], [-4.8, 14], [8, 10.8], [-7.1, 10.8], [-15, 13.5], [12.4, 14.5], [18.8, 14.5], [16, 16.6]], frei: [[-8.4, 6], [3.3, 20.3], [-2.4, 20.3], [6.8, 14], [-5.9, 14], [-15, 16], [12.4, 17]], farben: [[2.4, 5.5, 'hell'], [0.5, 6.4, 'sandrot'], [8, 3, 'sandrot'], [-3.4, 1.5, 'blaugrau'], [-15.3, 3.4, 'beige'], [11.35, 6.5, 'gruen'], [18.77, 7.6, 'sandgelb'], [-15.3, 13, 'braun']] },
  // Rechts und links der geschweifte Giebel, links davor der Treppenturm mit der Uhr, oben der offene Glockenturm mit der Zwiebelhaube
  Darmstadt: { teil: giebel.rathausDarmstadt, hoch: 20.2, da: [[8.8, 18], [8.8, 16.5], [5.5, 11.5], [12.1, 11.5], [-9.75, 18], [-7.8, 16.8], [0.45, 18.4], [1.2, 16.3], [-3, 14]], frei: [[5.9, 15.9], [11.7, 15.9], [-3, 16], [0.8, 16.8], [-6.4, 16], [15.4, 8]], farben: [[5, 8, 'beige'], [-7.55, 12.85, 'hell'], [3.1, 1.2, 'schwarz'], [3.1, 5.6, 'rot'], [0, 12.5, 'schwarz'], [5.08, 11, 'sandrot'], [0.45, 17.8, 'schwarz']] },
  // Zwei Giebel mit Voluten, dazwischen der offene Dachreiter, rechts Tor und Haus, dahinter der Kirchturm mit Uhr
  'Bad Hersfeld': { teil: giebel.rathausHersfeld, hoch: 23.6, da: [[-12.85, 21.1], [-16.26, 16.4], [1.46, 16.4], [-2.05, 21.1], [-7.35, 22.3], [-7.3, 20.5], [-12.8, 17], [-2, 17], [6.4, 20.8], [6.4, 17], [12.6, 10], [5.15, 4.6]], frei: [[-15.6, 19.5], [-10.2, 20.3], [0.8, 19.5], [-4.6, 20.3], [2.5, 21], [12.6, 13], [15, 15]], farben: [[-9.5, 9.6, 'beige'], [-17.9, 5, 'sandrot'], [-5.35, 2, 'braun'], [-12.8, 19.3, 'schwarz'], [5.2, 15.4, 'hell'], [7.4, 16, 'schwarz'], [12.6, 9.5, 'schiefer'], [13.9, 1.5, 'rot'], [-7.4, 15, 'blaugrau']] },
  // Lange blaue Front mit weißen Pilastern, in der Mitte der Giebel mit dem Wappen und davor die Halle mit sechs Pfeilern
  // Links der dunkle Turm mit dem offenen Helm, das helle Schiff mit dem Blechdach, rechts die Spitzen am Chor, davor die weiße Kunsthalle
  Basel: { teil: gotik.elisabethenkircheBasel, hoch: 43.1, da: [[-12.4, 42.5], [-15.2, 27.5], [-9.6, 27.5], [0, 18.8], [-4.35, 18.4], [9.6, 20.6], [13.4, 20.6], [11.5, 19.6], [15.04, 18.6], [-16, 9], [17.9, 1.2]], frei: [[-10.6, 40], [-12.4, 38], [-14.2, 40], [0, 21.2], [-15.4, 33], [19.6, 9], [-12.2, 26.4], [12.5, 21.4]], farben: [[-2, 14, 'beige'], [2.5, 17.5, 'blaugrau'], [-11, 14.05, 'schiefer'], [-11.2, 17.4, 'schiefer'], [-12.78, 18.32, 'blau'], [-11.81, 33, 'schwarz'], [-10.05, 3.1, 'hell'], [-10.05, 2.1, 'beige'], [9.6, 19, 'beige'], [-4.35, 17, 'braun'], [1.1, 9.1, 'schwarz'], [-8.8, 8.8, 'grau']] },
  // Der hohe Turm in der Mitte, rechts am Eck die Nadel des Erkers, die links fehlt, dazu die Figuren auf den beiden Giebeln
  Hamburg: { teil: renaissance.rathausHamburg, hoch: 37.8, da: [[0.02, 35.5], [1.32, 31], [-1.32, 31], [1.45, 27.2], [-1.45, 27.2], [2.9, 15], [-2.9, 15], [18.08, 12.6], [-18.08, 12.6], [18.6, 9.4], [-18.6, 9.4], [19.77, 12.6], [9.7, 10.9], [-9.7, 10.9], [5, 11.9]], frei: [[0.8, 34], [-0.8, 34], [2.4, 25], [-2.4, 25], [3.5, 18], [-3.5, 18], [9.7, 11.8], [-9.7, 11.8], [14.5, 11.8], [-19.77, 12.6]], farben: [[8, 10.4, 'graugruen'], [-8, 10.4, 'graugruen'], [0.4, 13.8, 'rot'], [0.97, 13.8, 'gelb'], [0.7, 14.3, 'schwarz'], [0, 8.2, 'hell'], [0.27, 8.55, 'rot'], [2, 12, 'beige'], [6, 1.15, 'sandgelb'], [5, 2.95, 'sandgelb'], [0, 22.7, 'schiefer'], [0.9, 24.6, 'graugruen'], [1.4, 26.7, 'gruen'], [0.1, 3.8, 'blaugrau'], [0.98, 17.6, 'schwarz'], [0.5, 21.3, 'beige'], [1.5, 4.4, 'schwarz'], [1.06, 6.5, 'graugruen'], [0, 1, 'schwarz']] },
  Helsinki: { teil: fronten.rathausHelsinki, hoch: 17.6, da: [[0.2, 13], [20.2, 10.9], [-20.2, 10.9], [14.5, 12.6], [-14.5, 12.6], [1.2, 16.6]], frei: [[19.4, 12.6], [-19.4, 12.6], [3, 14], [-1.5, 16.6]], farben: [[8.3, 7.4, 'blaugrau'], [-8.3, 7.4, 'blaugrau'], [19.2, 7, 'hell'], [3.21, 8, 'hell'], [1.34, 3, 'hell'], [6.7, 3, 'hell'], [9.3, 5.4, 'blaugrau'], [10.35, 0.5, 'sandgelb'], [0.3, 0.6, 'braun'], [2.6, 11.8, 'hell'], [0.35, 12.15, 'blau'], [0, 12.4, 'gelb']] },
  // Niedrige Halle mit elf Bögen, der mittlere am höchsten, darüber das geknickte Gesims und der Saalbau in drei Stufen
  Jerewan: { teil: schau.museumJerewan, hoch: 20.4, da: [[0.1, 20.1], [6, 19], [-6, 19], [7.7, 16], [-7.7, 16], [20, 10.6], [-20, 10.6], [0.1, 12.6]], frei: [[7.4, 19.3], [-7.4, 19.3], [9.7, 14], [-9.7, 14], [21.4, 5], [-21.4, 5], [15, 11.8], [-15, 11.8]], farben: [[1.7, 4, 'braun'], [6.1, 3, 'braun'], [12.9, 4.5, 'braun'], [-12.9, 4.5, 'braun'], [14.4, 6.8, 'beige'], [3.4, 9.6, 'beige'], [0.1, 15.4, 'blaugrau']] },
  'New York City': { teil: terrassen.bethesdaTerrace, hoch: 8.6, da: [[4.4, 7.6], [-4.4, 7.6], [10.85, 8.3], [-10.85, 8.3], [0, 6.3], [22.4, 7], [-22.4, 7], [15, 5]], frei: [[0, 7], [7.3, 7.2], [-7.3, 7.2], [9, 7.5], [15, 5.8], [-15, 5.8], [18, 6]], farben: [[1.375, 1.5, 'beige'], [7.3, 1.5, 'beige'], [4.4, 3.8, 'beige'], [16, 3, 'beige'], [7.02, 1.3, 'braun'], [-7.02, 1.3, 'braun'], [9.52, 1.3, 'braun'], [0.97, 1.3, 'braun'], [-1.78, 2.6, 'braun'], [10.85, 3, 'beige'], [2.75, 5, 'beige']] },
  Oslo: { teil: terrassen.monolithOslo, hoch: 20.1, da: [[0, 19.4], [0.7, 12], [-0.7, 12], [1.1, 5], [-1.1, 5], [3.33, 1.9], [-3.33, 1.9], [5.15, 3.4], [-5.15, 3.4], [9.1, 1.7], [-9.1, 1.7], [10, 1.05], [-15, 1.05], [2.6, 2]], frei: [[2, 10], [-2, 10], [3.2, 6], [-3.2, 6], [12, 4], [-12, 4], [1.6, 14], [-1.6, 14]], farben: [[0.6, 4, 'beige'], [0, 9, 'beige'], [0, 16, 'beige'], [3.33, 1.8, 'beige'], [1, 2.08, 'schwarz'], [-1, 2.08, 'schwarz'], [10, 1.05, 'beige'], [2.6, 2.4, 'sandgelb'], [22.5, 1.45, 'sandgelb']] },
  // der hohe Turm mit den offenen Ecken und dem eisernen Aufsatz, davor die beiden Türmchen, links und rechts je neun Achsen
  'San Francisco': { teil: metropolen.ferryBuilding, hoch: 32.8, da: [[0, 31], [0, 28.4], [0.7, 26.65], [-0.7, 26.65], [1.2, 24.7], [-1.2, 24.7], [2.35, 21.4], [-2.35, 21.4], [2.1, 14.7], [-2.1, 14.7], [2.1, 8], [-2.1, 8], [9.2, 6.6], [-9.2, 6.6], [14, 6.6], [-14, 6.6], [20.7, 5.5], [-20.7, 5.5]], frei: [[0.9, 28.6], [-0.9, 28.6], [1.7, 25.6], [-1.7, 25.6], [2.4, 23.4], [-2.4, 23.4], [2.7, 15], [-2.7, 15], [3, 8], [-3, 8], [12, 7.4], [-12, 7.4], [20.9, 6.6], [-20.9, 6.6]], farben: [[1.13, 15.3, 'hell'], [1.8, 11, 'hell'], [0.6, 19.6, 'schwarz'], [2, 19.6, 'hell'], [1.4, 22.3, 'hell'], [0.25, 23.8, 'schwarz'], [0, 28.2, 'schiefer'], [0.35, 3.5, 'blaugrau'], [0.35, 1, 'schwarz'], [3.95, 1, 'schwarz'], [7.55, 1.2, 'schwarz'], [7.55, 4.2, 'blaugrau'], [7.0, 5, 'blaugrau'], [14, 6.6, 'schiefer'], [10.5, 3.5, 'blaugrau'], [14.3, 1, 'schwarz'], [16.2, 1, 'schwarz']] },
  London: { teil: metropolen.nationalGallery, hoch: 15.8, da: [[0, 15.3], [0, 14.6], [1.5, 13], [-1.5, 13], [2.4, 11.2], [-2.4, 11.2], [2.3, 9], [-2.3, 9], [5.5, 8.05], [-5.5, 8.05], [14.7, 8.4], [-14.7, 8.4], [20.9, 10.7], [-20.9, 10.7], [21.5, 9.4], [-21.5, 9.4], [14.4, 11.4], [14.7, 9.6], [22, 7.6], [-22, 7.6]], frei: [[0.9, 14.6], [-0.9, 14.6], [2.4, 13.4], [-2.4, 13.4], [3.4, 10], [-3.4, 10], [7, 9.4], [-7, 9.4], [-14.4, 11.4], [18.4, 9.4], [-18.4, 9.4], [22.3, 9.4], [-22.3, 9.4]], farben: [[0.8, 13, 'schiefer'], [0.9, 9, 'beige'], [0, 5, 'sandgelb'], [0, 3, 'schwarz'], [3.15, 3, 'schwarz'], [0.787, 5, 'sandhell'], [4.6, 3.7, 'rot'], [-4.6, 3.7, 'rot'], [7.4, 2.25, 'blaugrau'], [7.22, 4.9, 'sandgelb'], [10.72, 4.9, 'sandgelb'], [14.7, 2.6, 'schwarz'], [15.82, 4, 'sandhell'], [14.5, 11.6, 'rot'], [14.4, 11.9, 'blau'], [4, 0.5, 'grau'], [10, 7.9, 'beige'], [8.0, 4, 'beige'], [9.8, 3.5, 'sandgelb'], [12, 0.5, 'sandgelb'], [9, 4, 'sandgelb'], [2.9, 7.6, 'sandgelb']], nah: [[-2.9, 7.6, 'gelb'], [2.75, 7.6, 'gelb']] },
  // die Oper mit drei Türen, sechs Säulen vor den Bogenfenstern, der Uhr zwischen den Flügelfiguren und dem Zinkdach
  Montpellier: { teil: montpellier.operMontpellier, hoch: 24.4, da: [[4.72, 24.1], [-4.72, 24.1], [0.05, 22.6], [8.85, 20.3], [-8.85, 20.3], [8.6, 18], [-8.6, 18], [8.62, 21], [-8.62, 21], [13.76, 17.6], [-13.76, 17.6], [14.4, 16.4], [-14.4, 16.4], [14.4, 10], [-14.4, 10], [14.45, 1], [-14.45, 1], [9.9, 17.2], [-9.9, 17.2]], frei: [[9.7, 19], [-9.7, 19], [7.9, 22.4], [-7.9, 22.4], [11.6, 17.3], [-11.6, 17.3], [2, 23.8], [-2, 23.8], [14.75, 8], [-14.75, 8], [12.6, 18.6], [-12.6, 18.6]], farben: [[-4.33, 2.2, 'graugruen'], [1.02, 2.2, 'graugruen'], [5.77, 2.2, 'graugruen'], [-12.6, 2, 'schwarz'], [-12.6, 3.5, 'graugruen'], [12.6, 2, 'schwarz'], [12.6, 3.5, 'graugruen'], [-5.75, 8.9, 'blaugrau'], [-4.33, 10.2, 'blaugrau'], [-6.45, 12.7, 'sandhell'], [-0.7, 8.9, 'blaugrau'], [0.72, 10.2, 'blaugrau'], [-1.4, 12.7, 'sandhell'], [4.35, 8.9, 'blaugrau'], [5.77, 10.2, 'blaugrau'], [3.65, 12.7, 'sandhell'], [-9.25, 10, 'sandhell'], [-7.6, 10, 'sandhell'], [-2.42, 10, 'sandhell'], [2.62, 10, 'sandhell'], [7.8, 10, 'sandhell'], [9.45, 10, 'sandhell'], [-6.77, 9, 'sandhell'], [-3.33, 9, 'sandhell'], [-1.72, 9, 'sandhell'], [1.72, 9, 'sandhell'], [3.33, 9, 'sandhell'], [6.77, 9, 'sandhell'], [-12.55, 8.2, 'blaugrau'], [-12.2, 11.2, 'sandhell'], [-13.05, 12.55, 'hell'], [-9.2, 17, 'sandhell'], [-4.98, 17.42, 'sandhell'], [-1.42, 17.6, 'blaugrau'], [-2.5, 19.1, 'blaugrau'], [-4.75, 19, 'schwarz'], [-6.5, 20.66, 'sandhell'], [-11, 15.9, 'sandhell'], [-2.42, 17, 'sandhell'], [12.55, 8.2, 'blaugrau'], [12.2, 11.2, 'sandhell'], [13.05, 12.55, 'hell'], [9.2, 17, 'sandhell'], [4.98, 17.42, 'sandhell'], [1.42, 17.6, 'blaugrau'], [2.5, 19.1, 'blaugrau'], [4.75, 19, 'schwarz'], [6.5, 20.66, 'sandhell'], [11, 15.9, 'sandhell'], [2.42, 17, 'sandhell'], [3, 14.9, 'hell'], [0.05, 17.9, 'hell'], [0.2, 19.7, 'blaugrau'], [0.9, 18.4, 'sandhell'], [1.2, 22, 'grau'], [-5, 7.6, 'sandhell'], [0.05, 7.6, 'sandhell'], [5.1, 7.6, 'sandhell']], nah: [[0.3, 10.8, 'blau'], [0.7, 10.8, 'hell'], [1, 10.6, 'rot'], [-4.6, 9.7, 'hell']] },
  Bamberg: { teil: bamberg.martinBamberg, hoch: 27.2, da: [[-1.9, 26.6], [-8.5, 22.2], [4.7, 22.2], [-12.7, 18.6], [8.9, 18.6], [-9, 18.9], [-13, 15], [9.2, 15], [-13.4, 6], [9.6, 6], [12, 6.4], [13.9, 3], [12, 3.95], [-1.9, 12.5]], frei: [[-11, 20.5], [7.2, 20.5], [-6.5, 25.4], [2.7, 25.4], [12, 8.4], [12, 4.8], [-14.6, 8], [11, 12]], farben: [[-1.9, 20.6, 'schwarz'], [-0.7, 20.1, 'gelb'], [-1.7, 15, 'blaugrau'], [-1.5, 2, 'schwarz'], [2.87, 18.3, 'hell'], [-6.67, 15.3, 'hell'], [3.35, 6.4, 'hell'], [-7.15, 3.2, 'hell'], [-10.95, 1.5, 'braun'], [7.15, 1.5, 'braun'], [-10.95, 5.9, 'blaugrau'], [-1.2, 9.7, 'hell'], [-1.9, 24.4, 'beige'], [-1.9, 27.1, 'gelb'], [-12.8, 19.05, 'gelb'], [5.4, 3, 'beige'], [-1.9, 22.4, 'beige'], [-9.9, 14.6, 'beige'], [12.25, 2, 'grau'], [12, 7.2, 'rot'], [-1.7, 7.6, 'blaugrau'], [-1.9, 12.62, 'sandgelb'], [-5, 5.9, 'sandgelb'], [-9.4, 18.8, 'beige'], [-0.36, 12.85, 'schiefer']] },
  Bocholt: { teil: bocholt.rathausBocholt, hoch: 32.8, da: [[-3.62, 30], [-3.62, 27], [0.05, 20], [12.62, 21.2], [12.62, 20], [-12.62, 21.2], [-12.62, 20], [12.62, 25.4], [-12.62, 25.4], [12.62, 23.5], [-12.62, 23.5], [6.1, 18.9], [-6.1, 18.9], [12.9, 6], [-12.9, 6], [12.9, 1], [-12.9, 1]], frei: [[-5.8, 24], [-1.4, 24], [0.8, 20.6], [6.1, 20.6], [-6.1, 20.6], [13.7, 22], [-13.7, 22], [13.4, 8], [-13.4, 8], [10.9, 23.4], [-10.9, 23.4]], farben: [[-10.45, 6.1, 'blaugrau'], [-10.45, 9.7, 'blaugrau'], [-7.35, 9.7, 'blaugrau'], [-4.25, 6.1, 'blaugrau'], [-4.25, 9.7, 'blaugrau'], [-1.15, 6.1, 'blaugrau'], [-1.15, 9.7, 'blaugrau'], [1.95, 6.1, 'blaugrau'], [1.95, 9.7, 'blaugrau'], [5.05, 6.1, 'blaugrau'], [5.05, 9.7, 'blaugrau'], [8.15, 6.1, 'blaugrau'], [8.15, 9.7, 'blaugrau'], [11.25, 6.1, 'blaugrau'], [11.25, 9.7, 'blaugrau'], [-1.15, 12.7, 'blaugrau'], [1.95, 12.7, 'blaugrau'], [-9.69, 7.3, 'weinrot'], [-9.69, 6.62, 'beige'], [-9.69, 10.5, 'weinrot'], [2.71, 7.3, 'weinrot'], [2.71, 6.62, 'beige'], [2.71, 10.5, 'weinrot'], [12.01, 7.3, 'weinrot'], [12.01, 6.62, 'beige'], [12.01, 10.5, 'weinrot'], [-1.95, 12.6, 'blaugrau'], [0.03, 7, 'beige'], [0.03, 3, 'beige'], [0.02, 9.5, 'beige'], [6.23, 7, 'beige'], [6.23, 3, 'beige'], [6.22, 9.5, 'beige'], [-12.37, 7, 'beige'], [-12.37, 3, 'beige'], [-12.38, 9.5, 'beige'], [12.43, 7, 'beige'], [12.43, 3, 'beige'], [12.42, 9.5, 'beige'], [-1.2, 2, 'schwarz'], [5, 2, 'schwarz'], [-10.5, 3, 'schwarz'], [-4.3, 3, 'schwarz'], [1.9, 3, 'schwarz'], [8.1, 3, 'schwarz'], [10.87, 2.2, 'hell'], [-6.9, 7.2, 'blaugrau'], [-8.6, 7.2, 'blaugrau'], [-6.4, 5.2, 'beige'], [-7.7, 8.42, 'weinrot'], [4.16, 12.5, 'beige'], [9.52, 12.5, 'beige'], [-4.16, 12.5, 'beige'], [-9.52, 12.5, 'beige'], [3.9, 12.5, 'schwarz'], [-3.9, 12.5, 'schwarz'], [9.25, 12.5, 'schwarz'], [-9.25, 12.5, 'schwarz'], [6, 16, 'schwarz'], [-6, 16, 'schwarz'], [3.1, 15.7, 'beige'], [1.68, 17.8, 'beige'], [4.05, 13.5, 'beige'], [4.85, 13.6, 'beige'], [2.3, 15.3, 'beige'], [-3.1, 15.7, 'beige'], [-1.68, 17.8, 'beige'], [-4.05, 13.5, 'beige'], [-4.85, 13.6, 'beige'], [-2.3, 15.3, 'beige'], [0.1, 15.2, 'beige'], [0.4, 17.6, 'beige'], [0.05, 18.8, 'beige'], [0.05, 19.9, 'beige'], [-3.65, 26, 'blaugrau'], [-12.9, 25.42, 'blaugrau'], [12.3, 25.42, 'blaugrau'], [12.4, 20.3, 'sandrot'], [-12.4, 20.3, 'sandrot']] },
  Bonn: { teil: bonn.muensterBonn, hoch: 41.7, da: [[-6.43, 39.9], [-6.43, 36], [-8.43, 27], [-4.43, 27], [-9.73, 20], [-3.13, 20], [-20.46, 21.9], [-20.43, 19], [-22.33, 15], [-18.53, 15], [19.54, 21.2], [18.27, 16], [20.87, 16], [0.07, 13.5], [16.07, 13.5], [-13.93, 11.5], [22.97, 11], [22.97, 2], [-22.93, 5], [-22.33, 2]], frei: [[-10.93, 24], [-1.93, 24], [-12.93, 14], [5.07, 15.5], [15.07, 15.5], [22.57, 17], [-23.13, 18], [17.57, 18], [-11.93, 20]], farben: [[-6.43, 30, 'schiefer'], [-6.95, 17.5, 'schwarz'], [-6.43, 17.6, 'schwarz'], [-6.13, 14, 'schwarz'], [-3.93, 19, 'beige'], [-6.43, 21.2, 'schwarz'], [-5.13, 6.2, 'blaugrau'], [-7.73, 3.05, 'blaugrau'], [-5.23, 3.05, 'blaugrau'], [-8.03, 9, 'schwarz'], [-6.43, 0.4, 'schwarz'], [10.27, 1.5, 'schwarz'], [10.27, 3.8, 'sandgelb'], [8.2, 2, 'sandgelb'], [0.07, 3.6, 'blaugrau'], [5.17, 3.6, 'blaugrau'], [15.37, 3.6, 'blaugrau'], [0.07, 8.6, 'blaugrau'], [0.07, 6.2, 'schiefer'], [2.62, 3, 'beige'], [2.62, 6.4, 'schwarz'], [2.62, 8.7, 'schwarz'], [5.17, 12.5, 'schiefer'], [19.57, 15, 'schwarz'], [19.57, 8, 'beige'], [-20.43, 20, 'schiefer'], [-20.43, 14.2, 'schwarz'], [-20.43, 11.5, 'schwarz'], [-19.93, 9, 'schwarz'], [-20.08, 0.6, 'schwarz'], [-14.53, 5.7, 'blaugrau'], [-20.43, 10.7, 'schwarz']] },
  Münster: { teil: muenster.prinzipalmarktMuenster, hoch: 28.6, da: [[3.4, 28], [3.4, 26], [5.5, 28], [1.33, 22], [1.33, 20.4], [-0.8, 18.4], [-0.8, 17], [0.25, 13], [2.35, 16.4], [4.39, 19.4], [-0.75, 10], [-0.75, 4], [-0.45, 1], [2.95, 1], [-12.9, 13], [-11.57, 15.2], [-10.13, 17.6], [-12.75, 9.4], [-11.65, 11.6], [-10.65, 13.9], [-13.85, 5], [9.7, 28], [9.7, 26], [7.6, 28], [11.77, 22], [11.77, 20.4], [13.9, 18.4], [13.9, 17], [12.85, 13], [10.75, 16.4], [8.71, 19.4], [13.85, 10], [13.85, 4], [13.55, 1], [10.15, 1], [-4.8, 13], [-6.13, 15.2], [-7.57, 17.6], [-4.95, 9.4], [-6.05, 11.6], [-7.05, 13.9], [-3.85, 5], [6.55, 25.6], [6.65, 1], [-8.8, 19.9], [-8.8, 18.4], [-8.45, 15], [-2.3, 6]], frei: [[0.25, 17.6], [2.35, 20.8], [4.45, 27], [-1.75, 14], [4.29, 21.6], [-13.75, 11.2], [-12.25, 14.6], [-10.85, 17], [-9.65, 18.9], [12.85, 17.6], [10.75, 20.8], [8.65, 27], [14.85, 14], [8.81, 21.6], [-3.95, 11.2], [-5.45, 14.6], [-6.85, 17], [-8.05, 18.9], [6.55, 27.4], [-2.3, 8]], farben: [[9.19, 1.9, 'beige'], [3.91, 1.9, 'beige'], [10.15, 1.1, 'beige'], [2.95, 1.1, 'beige'], [6.62, 1.1, 'beige'], [4.45, 17.18, 'gelb'], [4.45, 17, 'rot'], [4.45, 16.8, 'hell'], [4.79, 1.9, 'schwarz'], [1.25, 7.6, 'schwarz'], [4.78, 7.6, 'schwarz'], [2.95, 14.5, 'beige'], [0.25, 10.9, 'beige'], [1.33, 15, 'grau'], [4.25, 14.2, 'schwarz'], [-0.8, 15.5, 'grau'], [8.65, 17.18, 'gelb'], [8.65, 17, 'rot'], [8.65, 16.8, 'hell'], [8.31, 1.9, 'schwarz'], [11.85, 7.6, 'schwarz'], [8.32, 7.6, 'schwarz'], [10.15, 14.5, 'beige'], [12.85, 10.9, 'beige'], [11.77, 15, 'grau'], [8.45, 14.2, 'schwarz'], [13.9, 15.5, 'grau'], [6.55, 19.9, 'gelb'], [6.55, 24.9, 'schwarz'], [6.55, 4.9, 'beige'], [-8.95, 8.44, 'gelb'], [-8.95, 8.24, 'rot'], [-8.95, 8.04, 'hell'], [-2.3, 1.5, 'schwarz'], [-2.3, 6, 'weinrot'], [-5.45, 1.6, 'schwarz'], [-12.6, 1.6, 'schwarz'], [-6.17, 5.5, 'blaugrau'], [-13.1, 5.5, 'blaugrau'], [-5.83, 9, 'blaugrau'], [-8.85, 6.9, 'beige'], [-4.8, 12.8, 'grau'], [-8.8, 20.25, 'gelb'], [-3.95, 9.4, 'gelb'], [-13.75, 9.4, 'gelb']] },
  Caorle: { teil: caorle.domplatzCaorle, hoch: 42, da: [[11.17, 38.9], [11.17, 35], [12.2, 34.1], [10, 34.1], [8.05, 20], [14.15, 20], [8.05, 1], [14.15, 1], [8, 28], [14.2, 28], [-5.47, 13.2], [-10.45, 11.5], [-10.5, 11.65], [-0.35, 11.5], [-15.45, 6], [4.65, 6], [-15.45, 1], [4.65, 1]], frei: [[9.2, 35], [13, 35], [7.2, 12], [6.3, 5], [6.3, 2], [15.2, 10], [7.4, 29], [14.8, 29], [-6.3, 14.4], [-13, 9.2], [2.2, 9.2], [-8.9, 13], [-1.9, 13]], farben: [[10.68, 25.8, 'schwarz'], [11.52, 25.8, 'schwarz'], [11.17, 21, 'schwarz'], [13.42, 21, 'schwarz'], [8.78, 21, 'schwarz'], [11.17, 13.8, 'schwarz'], [10.68, 10.8, 'schwarz'], [11.52, 10.8, 'schwarz'], [10.68, 17.1, 'schwarz'], [11.52, 17.1, 'schwarz'], [12.28, 17.1, 'sandrot'], [11.17, 16.33, 'beige'], [11.17, 27.95, 'beige'], [11.17, 33, 'weinrot'], [11.17, 38.95, 'beige'], [11.17, 5, 'sandrot'], [9.2, 2, 'sandrot'], [13.7, 1, 'sandgelb'], [-5.7, 1.5, 'graugruen'], [-5.2, 9.45, 'graugruen'], [-5.4, 12.1, 'schwarz'], [-12.95, 5.05, 'schwarz'], [2.15, 5.05, 'schwarz'], [-13.1, 1.2, 'schwarz'], [2.3, 1.2, 'schwarz'], [-7.25, 1.6, 'graugruen'], [-3.55, 1.6, 'graugruen'], [-8.3, 7, 'sandgelb'], [-6.55, 9.25, 'beige'], [-5.4, 3.3, 'beige']] },
  Valencia: { teil: valencia.plazaValencia, hoch: 26.4, da: [[-11.3, 21.5], [-11.3, 16.5], [-16.5, 12.5], [-6.2, 12.5], [-22, 9.6], [-1.2, 9.6], [-22, 4], [0.6, 7], [3.5, 10.9], [3.4, 6], [12.2, 23], [8.8, 20], [15.6, 20], [22.5, 14], [22.5, 2], [16.9, 15.9]], frei: [[-14.5, 18.5], [-8, 18.5], [-20, 12], [0.6, 10.5], [0.6, 2.5], [6, 13], [19.5, 18], [22, 17], [7, 17]], farben: [[15.35, 7.55, 'beige'], [18.45, 7.55, 'beige'], [15.5, 13.7, 'beige'], [-10.6, 16.2, 'blaugrau'], [-11.3, 12.2, 'sandgelb'], [-10.84, 19.4, 'hell'], [-4.7, 2, 'schwarz'], [-13.55, 2, 'schwarz'], [-6.8, 3.6, 'sandrot'], [-17.0, 6, 'sandhell'], [8.32, 6, 'schwarz'], [8.32, 1.4, 'beige'], [16.4, 1.5, 'braun'], [17.3, 11.0, 'blaugrau'], [16.9, 13.3, 'blaugrau'], [16.9, 10.0, 'beige'], [17.4, 12.2, 'blaugrau'], [12.45, 21, 'hell'], [12.45, 16, 'hell'], [21.9, 8, 'beige'], [19.2, 14, 'sandgelb'], [16.9, 8.05, 'schwarz'], [-11.3, 13.8, 'beige'], [0.6, 7, 'blaugrau']] },
  Berlin: { teil: metropolen.rathausBerlin, hoch: 39.4, da: [[0.03, 38], [0.3, 33], [0.9, 32.1], [3.3, 30.5], [-3.3, 30.5], [2, 26], [3.2, 24.6], [-3.2, 24.6], [3.27, 16], [-3.27, 16], [4.1, 14.4], [-4.1, 14.4], [12, 11], [-12, 11], [20.6, 11], [-20.6, 11], [0.9, 39]], frei: [[1.2, 34], [-1.2, 34], [3.7, 22], [-3.7, 22], [3.8, 18], [-3.8, 18], [5, 14], [-5, 14], [12, 12], [-12, 12], [20.6, 12]], farben: [[0, 26.99, 'hell'], [2, 22, 'rot'], [9.5, 7.1, 'rot'], [0.42, 20.8, 'blaugrau'], [0.2, 4.6, 'schwarz'], [11.3, 4.4, 'blaugrau'], [11.3, 1.6, 'blaugrau'], [0.3, 1, 'schwarz'], [10, 0.5, 'grau'], [1.55, 18.7, 'sandgelb'], [0.2, 33.6, 'blaugrau'], [2.62, 26, 'rot'], [0.22, 12.4, 'schwarz'], [2.8, 26.4, 'sandgelb'], [0.9, 39.25, 'rot'], [0.9, 38.8, 'hell'], [0.9, 38.27, 'rot']] },
  // zwei schräge Blöcke, dazwischen die offene Straße, daneben die Klingen, davor die zwei Masten; auf Malta seitenverkehrt gebaut
  Valletta: { teil: mauern.stadttorValletta, hoch: 25.2, da: [[4.53, 20], [-4.53, 20], [4.52, 24.4], [8, 9], [-8, 9], [-12.2, 11], [12.2, 11], [-15.8, 11], [-21.5, 11], [16, 15.8], [-11, 14], [-18.5, 13.8], [20, 8]], frei: [[0, 2], [0, 6], [0, 12], [3, 9], [-3, 9], [4.9, 11.2], [-16, 14.6], [10, 17.5], [0, 22]], farben: [[4.53, 16, 'hell'], [12.2, 10, 'schiefer'], [8, 5, 'beige'], [18, 6, 'sandgelb'], [15.9, 11, 'sandgelb'], [17.8, 14.37, 'graugruen'], [-14.8, 6, 'schiefer'], [-18.5, 13, 'blaugrau'], [-11, 13, 'beige']] },
  // die Torre del Filarete in fünf Stufen bis zur Laterne, zwei niedrige Mauern, an den Ecken die runden Türme mit Kegeldach
  Mailand: { teil: altstaedte.castelloMailand, hoch: 33.1, da: [[0.03, 32.3], [0.3, 31], [1.2, 30], [1.15, 28.9], [1.25, 29.15], [1.7, 24.5], [-1.7, 24.5], [2.7, 21.9], [-2.7, 21.9], [2.5, 18], [-2.5, 18], [5.3, 14], [-5.3, 14], [4.8, 10], [-4.8, 10], [10, 7], [-10, 7], [19.27, 17], [-19.23, 17], [22, 12], [-22, 12], [21.9, 5], [-21.9, 5]], frei: [[3.2, 18], [-3.2, 18], [2.4, 24.5], [-2.4, 24.5], [1.8, 29], [-1.8, 29], [10, 10], [-10, 10], [15.2, 11], [-15.2, 11], [19.9, 17], [-19.9, 17], [6.2, 14], [-6.2, 14], [0.5, 32.5]], farben: [[12, 4.6, 'rot'], [-12, 4.6, 'rot'], [4.4, 6.6, 'rot'], [2.2, 17, 'rot'], [20.8, 5, 'schiefer'], [-20.8, 5, 'schiefer'], [20.4, 11.6, 'rot'], [0.3, 1, 'schwarz'], [0.9, 5.8, 'hell'], [1.2, 18.76, 'blaugrau'], [0.8, 18.5, 'sandgelb'], [0.5, 30.6, 'schwarz'], [19.6, 13.9, 'sandrot'], [0.2, 24.6, 'schwarz'], [9.8, 5.4, 'hell']], nah: [[1.7, 22.8, 'rot']] },
  // lange Front mit fünf Feldern, das steile Dach, links Ecktürmchen und Granusturm, rechts der runde Marktturm mit dem Anbau
  Aachen: { teil: altstaedte.rathausAachen, hoch: 35.2, da: [[12.62, 34.5], [12.7, 31], [13.8, 28], [11.4, 28], [13.9, 22], [15.3, 18.6], [9.9, 18.6], [17.5, 10], [-16.38, 31.5], [-16.3, 28.5], [-15.2, 22], [-17.6, 22], [-19.08, 22], [-19.6, 12], [-6, 21], [6, 21], [-11.9, 22.6], [-1.5, 22.6], [15.8, 11], [19.4, 6]], frei: [[14.6, 25], [10.6, 25], [-14.4, 24], [-18.3, 24], [-6, 22.6], [6, 22.6], [18.5, 14], [-18.2, 21], [19.7, 8.4], [10, 22.5]], farben: [[-6, 21.2, 'schiefer'], [12.7, 32, 'schiefer'], [16.8, 13, 'beige'], [-15.98, 9.6, 'blaugrau'], [-15.98, 4, 'blaugrau'], [-14.25, 10.5, 'blaugrau'], [14.45, 9.75, 'schwarz'], [15.7, 7, 'beige'], [17.9, 1, 'braun'], [-3.4, 0.6, 'braun'], [-10, 1.5, 'schwarz'], [-14.3, 6, 'beige']], nah: [[12.62, 24.5, 'blaugrau'], [14.45, 10.86, 'gelb']] },
  // links das Rathaus mit dem hohen Turm und seinem Helm, dann sieben Schauseiten: senfgelb, weinrot, Artushof, Schöffenhaus, ziegelrot, golden
  Danzig: { teil: hanse.langerMarktDanzig, hoch: 42.7, da: [[-17.9, 41.3], [-17.9, 39], [-17.9, 36.5], [-17.9, 33], [-19, 28], [-16.6, 28], [-20, 28.5], [-15.8, 28.5], [-20.3, 22], [-15.6, 22], [-21.7, 17], [-12, 12], [-8.45, 12.4], [-4.75, 12.3], [1.7, 13], [5.1, 15.5], [-1.7, 15.5], [9.85, 15.3], [15.55, 16.2], [20.45, 15.5], [22.8, 12]], frei: [[-22, 24], [-13, 20], [-10, 12.2], [-6.6, 12], [-2.9, 12.5], [6.4, 13.5], [12.9, 15], [17.6, 15.6], [18.1, 17.5]], farben: [[-18.2, 24.5, 'schwarz'], [-15.8, 20, 'weinrot'], [-13.8, 6.5, 'weinrot'], [-18.5, 28.2, 'graugruen'], [-17.9, 35, 'graugruen'], [-9.95, 6.6, 'gelb'], [-8.45, 4.6, 'gelb'], [-4.75, 5.5, 'rot'], [-1.28, 5, 'blaugrau'], [2.2, 5, 'blaugrau'], [3.2, 8.9, 'hell'], [1.7, 2, 'rot'], [1.7, 16, 'graugruen'], [8.84, 7, 'weinrot'], [9.85, 5, 'blaugrau'], [9.4, 6.2, 'blaugrau'], [15.55, 9, 'rot'], [15.55, 14.98, 'schwarz'], [14.5, 12.28, 'schwarz'], [22.77, 9, 'hell'], [20.45, 11.6, 'hell'], [20.45, 6.4, 'blaugrau']], nah: [[-17.9, 17.4, 'schwarz'], [9.85, 12.05, 'gelb'], [20.45, 6.4, 'gruen']] },
  // unten sechs Terrassen mit grünen Türen und der Treppe, oben das lange gelbe Schloss, in der Mitte die Kuppel mit dem Kranz
  Potsdam: { teil: schloss.schlossSanssouci, hoch: 16.6, da: [[0, 16.52], [-1.2, 16.52], [1.2, 16.52], [-2.6, 15.2], [2.6, 15.2], [-3.9, 13.5], [3.9, 13.5], [-15, 13.2], [15, 13.2], [-10, 14.2], [10, 14.2], [-20, 13], [20, 13], [-21.5, 7], [21.5, 7], [-22.6, 2], [22.6, 2]], frei: [[-4.4, 15.5], [4.4, 15.5], [-16, 14.6], [16, 14.6], [-20.7, 10.5], [20.7, 10.5], [-22.6, 6], [22.6, 6]], farben: [[0.9, 15.4, 'graugruen'], [-11.75, 14.2, 'schwarz'], [4.75, 10, 'gelb'], [-14.15, 9.5, 'gelb'], [-15.24, 10, 'blaugrau'], [5.86, 10, 'blaugrau'], [-10.44, 10.2, 'blaugrau'], [0.13, 10.4, 'blaugrau'], [6.55, 11.3, 'beige'], [-18.05, 10, 'blaugrau'], [0, 4, 'beige'], [3.3, 0.3, 'beige'], [0, 13.6, 'schiefer'], [-3.55, 0.7, 'blaugrau'], [22.3, 1.5, 'graugruen'], [-21.4, 6, 'graugruen'], [12, 12.2, 'beige']], nah: [[9, 11.5, 'gelb']] },
  // links der schlanke Turm mit dem Helm aus Stein, daneben das Langhaus mit dem rotbraunen Dach, die Vorhalle und der Anbau mit der Rosette
  Ludwigsburg: { teil: ludwigsburg.marktplatzLudwigsburg, hoch: 36.4, da: [[18.35, 34], [-3.15, 34], [18.35, 29], [-3.15, 26], [18.35, 20], [-3.15, 20], [7.6, 22.8], [7.6, 24.8], [3.4, 19], [0.9, 14], [14.3, 14], [-5, 12.3], [20.2, 12.3], [18.35, 2], [-15.3, 14], [-15.3, 8], [-21.6, 5], [-9, 5]], frei: [[1.2, 19], [14, 19], [7.6, 27], [18.35, 37.4], [-6.3, 20], [21.6, 20], [-7.2, 6], [-15.3, 15.5], [-21.6, 13], [12.6, 23]], farben: [[4.9, 10, 'sandrot'], [7.6, 8, 'blaugrau'], [7, 2, 'braun'], [4.9, 18, 'sandrot'], [7.6, 17.2, 'gelb'], [7.6, 16, 'blaugrau'], [1.25, 6.4, 'blaugrau'], [-2.78, 6.4, 'blaugrau'], [-3.15, 20.2, 'rot'], [-2.45, 17.35, 'hell'], [-3.15, 24.6, 'rot'], [-3.15, 25.6, 'schiefer'], [-3.15, 28.4, 'rot'], [-3.15, 33, 'schiefer'], [7.6, 24.8, 'gelb'], [-0.3, 15.2, 'gelb'], [-0.7, 6, 'beige'], [-5.05, 20, 'beige'], [-14.8, 11.2, 'hell'], [-16.8, 11.4, 'rot'], [-15.3, 9.3, 'gelb'], [-13.39, 2, 'schwarz'], [-9.56, 2, 'schwarz'], [-3.15, 1.2, 'braun'], [10.8, 21.6, 'beige']] },
  Kopenhagen: { teil: alban.albanKopenhagen, hoch: 36.4, da: [[-11.3, 34], [-11.3, 30], [-12.4, 24], [-10.2, 24], [-13.8, 15], [-8.8, 15], [-6.8, 12.6], [5.4, 12.6], [12.6, 10.8], [9.7, 9.9], [-7.1, 6.3], [-9.1, 4], [13.9, 2]], frei: [[-13.8, 21], [-8.8, 21], [-13.3, 26], [-9.3, 26], [-3, 14.6], [9, 12.4], [-15, 12], [14.9, 6]], farben: [[-12.6, 19.4, 'beige'], [-11.64, 14.6, 'blaugrau'], [-3.2, 4.5, 'schiefer'], [-3, 10, 'weinrot'], [7, 10.6, 'weinrot'], [-5.96, 2, 'beige'], [-7.5, 1.6, 'sandrot'], [9.7, 6.58, 'schiefer'], [9.7, 7, 'sandhell'], [9.7, 3.2, 'blaugrau'], [8.4, 5.4, 'schiefer'], [-5.88, 4, 'schiefer'], [9.7, 9.5, 'sandhell']] },
  // in der Mitte das hohe Wasserschloss mit dem Bogen, daneben die Säulengänge mit den Pavillons, vorn die beiden Museen
  Marseille: { teil: longchamp.palaisLongchamp, hoch: 16.1, da: [[-1.3, 14.4], [1.3, 14.4], [0, 13], [-2.5, 11.9], [2.5, 11.9], [-4.4, 11], [4.4, 11], [-5.35, 8.6], [5.35, 8.6], [-13.8, 10.9], [13.8, 10.9], [-17.3, 11.9], [17.3, 11.9], [-21.4, 11.9], [21.4, 11.9], [-22.8, 9], [22.8, 9], [-15.4, 7], [15.4, 7]], frei: [[-3.2, 13.5], [3.2, 13.5], [-8.5, 8.8], [8.5, 8.8], [-11.2, 10], [11.2, 10], [-13.8, 12.2], [13.8, 12.2], [-19.35, 12.6], [19.35, 12.6]], farben: [[1.9, 12.2, 'sandhell'], [3.78, 5.05, 'sandhell'], [0.9, 8.2, 'grau'], [22.2, 9.8, 'sandhell'], [0, 5.2, 'hell'], [0, 2.75, 'beige'], [0, 1.75, 'beige'], [0, 0.72, 'grau'], [3.12, 1.9, 'schwarz'], [10, 0.8, 'graugruen'], [13.8, 5.4, 'schiefer'], [15.1, 6.3, 'sandhell'], [19.42, 6.9, 'blaugrau'], [-22.03, 3.1, 'blaugrau'], [16.6, 0.7, 'schiefer'], [19.35, 9.6, 'hell']] },
  // breite gelbe Wand mit sieben tiefen Bogennischen, davor die Terrasse mit Masten und Statuen, rechts die niedrigere Kunsthalle
  Göteborg: { teil: altstaedte.konstmuseumGoeteborg, hoch: 16.5, da: [[-22.5, 15.5], [17.2, 15.5], [-2.6, 16.3], [-22.4, 8], [10, 13], [20, 10.55], [20, 9.4], [20, 5], [22.2, 5], [-22, 3], [-18, 3.1]], frei: [[18.4, 13], [21, 12], [-22.95, 10], [20, 11.2]], farben: [[-0.85, 9, 'gelb'], [-2.6, 7.2, 'hell'], [0.91, 7.2, 'sandgelb'], [-13.13, 7.2, 'sandgelb'], [7.93, 7.2, 'sandgelb'], [-2.2, 9.1, 'schwarz'], [-2.9, 13, 'gelb'], [-0.85, 4.9, 'grau'], [-2.2, 5, 'schwarz'], [-16.6, 9.5, 'hell'], [11.8, 9.6, 'blaugrau'], [-7.87, 5.8, 'gruen'], [2.67, 5.8, 'gruen'], [-3.2, 1.2, 'blaugrau'], [-7.2, 1.5, 'blaugrau'], [20, 6, 'gelb'], [20, 0.3, 'grau'], [20, 9.4, 'schwarz'], [-2.63, 9.5, 'hell']], nah: [[-19.5, 6.5, 'sandrot'], [-19.5, 9, 'sandrot'], [-9, 2.5, 'schwarz']] },
  // links das runde Querhaus mit der grünen Kuppel dahinter, das niedrige Langhaus, rechts der hohe helle Turm mit grüner Haube
  Salzburg: { teil: altstaedte.domSalzburg, hoch: 36.6, da: [[17.6, 36.4], [17.62, 34.5], [18.2, 33], [19.4, 30.4], [15.8, 30.4], [19.7, 28], [15.5, 28], [20.6, 26.7], [14.6, 26.7], [20.1, 22], [15.1, 22], [20.1, 15], [15.1, 15], [-10.98, 35.5], [-10.9, 33.5], [-10, 30], [-7, 26], [-15, 26], [-6.6, 20], [-15.4, 20.8], [-5.4, 10], [-16.6, 17], [0, 14], [10, 14], [-20, 11], [21.4, 7]], frei: [[-8.8, 31], [-13.2, 31], [-4.8, 24], [-17.2, 24], [0, 17], [10, 17], [14, 20], [21.4, 20], [21.2, 14], [21.4, 9.4], [16, 33], [19.2, 33], [-20.6, 17]], farben: [[-9, 26, 'graugruen'], [-13.4, 25.2, 'graugruen'], [19, 30.2, 'gruen'], [16.2, 30.2, 'gruen'], [19.6, 23, 'beige'], [17.6, 21, 'schwarz'], [19.6, 14, 'beige'], [-3.2, 5.8, 'beige'], [7, 5.8, 'beige'], [-10.3, 11, 'beige'], [0, 11.5, 'schiefer'], [-2.4, 7.4, 'blaugrau'], [17.6, 13, 'blaugrau'], [17.86, 16.38, 'hell'], [17.76, 17.13, 'schwarz'], [-10.98, 34.7, 'gelb'], [21.4, 1, 'schwarz']], nah: [[-11, 16.7, 'beige'], [17.6, 17.06, 'gelb']] },
  // die runde Kapelle mit den zwei Aposteln und dem Stern, das Türmchen, der lange Flügel und links der Brunnen im Käfig
  Prag: { teil: mauern.burghofPrag, hoch: 21.6, da: [[-9.02, 21.2], [-9, 18], [-9, 16], [-9, 14.5], [-13, 13.4], [10, 15.6], [20, 14], [1.4, 16.8], [16.4, 16.8], [-18.6, 6.6], [-17, 16.8]], frei: [[-6, 18], [-12, 18], [5, 17.2], [21.9, 15.9], [13, 17], [-21, 17.4]], farben: [[-9, 11.3, 'hell'], [-9, 8.4, 'blaugrau'], [-12.1, 7.4, 'braun'], [-5.9, 7.4, 'braun'], [-9, 14.55, 'gelb'], [-9, 19.3, 'graugruen'], [-9, 16, 'schiefer'], [6, 14, 'blaugrau'], [0.4, 8.5, 'beige'], [-2.2, 6, 'hell'], [-17, 16.4, 'hell'], [-18.59, 3, 'schwarz']] },
  Stockholm: { teil: fronten.kulturhusetStockholm, hoch: 17.6, da: [[-4.9, 16.6], [-5.4, 15.4], [-8.6, 15.3], [-22.3, 13.8], [22.4, 12], [19.6, 14], [16, 14.3], [2.6, 15]], frei: [[-2, 16.9], [0.5, 15.4], [12.8, 15.4], [-14, 15.2], [22.4, 14.4], [17.5, 14.2]], farben: [[2, 3.6, 'beige'], [10, 6.6, 'schwarz'], [2, 11.7, 'beige'], [12, 5.6, 'blaugrau'], [0.14, 4.8, 'rot'], [-3.8, 4.8, 'rot'], [-5.5, 1.6, 'rot'], [-11.5, 1.6, 'rot'], [-8.6, 15.2, 'graugruen'], [-4.6, 15.5, 'blaugrau'], [4.3, 1.6, 'beige'], [-1.3, 11, 'grau'], [-0.8, 8, 'grau']] },
};
/** Farbtöne der Bauwerke, gemessen an der Farbe der Ecken (linear, 0 bis 1). */
const TON = {
  schwarz: c => Math.max(...c) < 0.14,
  hell: c => Math.min(...c) > 0.6,
  schiefer: c => Math.max(...c) < 1.4 * Math.min(...c) && Math.max(...c) < 0.3,
  grau: c => Math.max(...c) < 1.3 * Math.min(...c) && Math.min(...c) > 0.15 && Math.max(...c) < 0.6,
  beige: ([r, g, b]) => r > g && g > b && r < 2.5 * b && r > 0.2,
  rot: ([r, g, b]) => r > 2.5 * g && r > 3 * b,
  weinrot: ([r, g, b]) => r > 2.2 * g && r < 3.2 * g && g > 1.1 * b,
  sandrot: ([r, g, b]) => r > 1.75 * g && r < 2.6 * g && g > 1.2 * b,
  sandgelb: ([r, g, b]) => r > 1.2 * g && r < 1.75 * g && g > 1.2 * b,
  sandhell: ([r, g, b]) => r > 0.65 && b > 0.45 && r > 1.2 * b,
  gelb: ([r, g, b]) => r > g && g > 3 * b && r < 3 * g,
  gruen: ([r, g, b]) => g > 3 * r && g > b,
  graugruen: ([r, g, b]) => g > 1.3 * r && g < 3 * r && g > b,
  blau: ([r, g, b]) => b > 2 * g && b > 3 * r,
  blaugrau: ([r, g, b]) => b > 1.2 * r && g > 1.1 * r && b < 2 * g,
  braun: ([r, g, b]) => r > g && g > b && r < 0.2,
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

// Ein Spitzbogen hat seine Spitze genau über der Mitte und ist links wie rechts gleich. Bis zum 29.12.2026 saß die höchste
// Ecke daneben, der Bogen war schief und zu niedrig
for (const [w, h] of [[1.4, 2.6], [0.5, 1.15], [3, 5.7], [4, 2.2], [2, 1.2]]) {
  for (const n of [3, 4, 5, 6, 8]) {
    const rand = arch(7, w, 2, h, n, true);
    const wo = `Spitzbogen ${w} × ${h}, ${n} Teile`;
    const spitze = rand.filter(([, y]) => y > 2 + h - 1e-9);
    assert.ok(spitze.length === 1 && Math.abs(spitze[0][0] - 7) < 1e-9 && Math.abs(spitze[0][1] - 2 - h) < 1e-9, wo + ': Die Spitze sitzt nicht über der Mitte oder nicht auf der Höhe');
    assert.ok(rand.every(([x, y]) => rand.some(([u, v]) => Math.abs(u + x - 14) < 1e-9 && Math.abs(v - y) < 1e-9)), wo + ': links und rechts sind verschieden');
    assert.ok(rand.every(([x, y]) => Math.abs(x - 7) < w / 2 + 1e-9 && y > 2 - 1e-9), wo + ': ragt über die Öffnung hinaus');
  }
}

for (const [ort, soll] of Object.entries(UMRISSE)) {
  for (const fern of [false, true]) {
    const wo = ort + (fern ? ' (fern)' : '');
    const flaechen = ansicht(city.landmarks.geo('platz-' + ort, fern), LANDMARK_DIMS['platz-' + ort].w / 2 - soll.teil.w / 2, soll);
    const etwas = ([x, y]) => flaechen.some(f => vorn(f, x, y) !== null);
    assert.deepEqual(soll.da.filter(p => !etwas(p)), [], wo + ': Hier fehlt etwas vom Bauwerk');
    assert.deepEqual(soll.frei.filter(etwas), [], wo + ': Hier müsste man hindurch oder vorbei sehen');
    for (const [x, y, ton] of [...(soll.farben ?? []), ...((!fern && soll.nah) || [])]) {
      const da = flaechen.map(f => ({ z: vorn(f, x, y), farbe: f.farbe })).filter(f => f.z !== null).sort((f, g) => g.z - f.z);
      assert.ok(da.length && TON[ton](da[0].farbe), `${wo}: Bei ${x}/${y} müsste es ${ton} sein, dort ist ${da.length ? da[0].farbe.map(v => v.toFixed(2)) : 'nichts'}`);
    }
    const hoch = Math.max(...flaechen.flat().map(([, y]) => y));
    assert.ok(Math.abs(hoch - soll.hoch) < 0.4, `${wo}: ${hoch.toFixed(1)} m hoch statt ${soll.hoch} m`);
  }
}
// Davor bleibt der Platz frei: Die Marktstände standen genau vor den Stuhlbeinen, dem Dach des Hauses und der Schrift der Boje
assert.deepEqual(verstellt, [], 'Marktstände vor einem bekannten Bauwerk');
assert.deepEqual(places.filter(ort => city.landmarkFor(ort).some(m => m.frei)).map(ort => ort.key).sort(), Object.keys(UMRISSE).sort(), 'Zu jedem bekannten Bauwerk gehört ein Umriss');
console.log(Object.keys(UMRISSE).length + ' echte Bauwerke mit ihrem Umriss, nah und fern, ohne Marktstände davor');
