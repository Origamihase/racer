// Grüne Flächen der Bausteine im Schnee (#537). Alle nach oben zeigenden Dreiecke
// einer Farbe zusammen betrachten, sonst rutscht der fein unterteilte Wald durch.
import assert from 'node:assert/strict';
import { installDom } from './lib/fakedom.mjs';
installDom();
const { W, weichheit, NADEL, WIESE, RINDE, REETDACH, KUPPEL, STOFFDACH, DACH, HANG, HECKE } = await import('../src/curve.js');
const { Bau, lin } = await import('../src/world/kit/citycore.js');
const { stil } = await import('../src/world/kit/stil.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { kalender, jahreszeit, schneedecke } = await import('../src/world/jahreszeit.js');
const { Towns } = await import('../src/world/xxl/towns.js');
const { loadLandscape } = await import('../src/map/landscape.js');
const { gradAmOrt } = await import('../src/world/temperatur.js');
const { places } = await import('../src/map/graph.js');
const { herrenhausen } = await import('../src/world/kit/herrenhausen.js');

// Die Helligkeit schwankt über das Modell. Die Verhältnisse der Farbkanäle bleiben.
// Nur bekannte Anstriche ausnehmen, nie ein ganzes Modell oder eine ganze Stadt.
const farbton = (r, g, b) => Math.round(r / g * 10000) * 10001 + Math.round(b / g * 10000);
const ausnahmen = new Set([
  // Brücken, Wuppertaler Schwebebahn, Container, Boot, Markt und Ladesäulen
  0x6a9a7c, 0x5f7f77, 0x4a645d, 0x5f9a6e, 0x3f6b55, 0x205439, 0x2f8f4e,
  // Patina, Metall, Dachkanten und Turmschmuck, teils an Flachdächern
  0x237665, 0x86ac9e, 0x7fae9f, 0x5f9a84, 0x5f8f7b, 0x7fae96, 0x699791, 0x6fa58c,
  0x7fb8a4, 0x5f9a86, 0x6aa35a, 0x7fae98, 0x5f6a66, 0x5a8c77, 0x77a993, 0x6f9c86, 0x5f8e7c,
  // Putz, Blenden und Flachdächer
  0xb9dbb9, 0x4d7265, 0x2f4b40, 0xa8e0cf, 0xb8d890, 0xa8d8c0, 0xb9dcb0, 0x7fbfa0,
  0x5ec8c0, 0xc6e05a, 0x3f8f8a, 0xe6ecc9, 0x9fb08a,
  // Flussbett des Inns
  0x5d9c94,
].map(c => farbton(...lin(stil(c)))));

const bedeckt = new Set([WIESE, NADEL, 1, DACH, STOFFDACH, REETDACH, KUPPEL, HANG, HECKE]);
const fehler = [];
let zahl = 0;
function pruefe(name, g, fern, grenze = 30) {
  if (!g) return;
  zahl++;
  let frei = 0;
  let hang = 0;
  for (const geo of [g.fixed, g.tint]) {
    if (!geo) continue;
    const { position: p, color: c, cwForm: f } = geo.attributes;
    const idx = geo.index;
    const ecke = i => idx ? idx.getX(i) : i;
    for (let t = 0; t < (idx?.count ?? p.count); t += 3) {
      const i = ecke(t), j = ecke(t + 1), k = ecke(t + 2);
      const r = c.getX(i) + c.getX(j) + c.getX(k);
      const gruen = c.getY(i) + c.getY(j) + c.getY(k);
      const blau = c.getZ(i) + c.getZ(j) + c.getZ(k);
      if (gruen <= 0 || gruen < 1.07 * Math.max(r, blau)) continue;
      const ax = p.getX(j) - p.getX(i), ay = p.getY(j) - p.getY(i), az = p.getZ(j) - p.getZ(i);
      const bx = p.getX(k) - p.getX(i), by = p.getY(k) - p.getY(i), bz = p.getZ(k) - p.getZ(i);
      const ny = az * bx - ax * bz;
      if (ny <= 0) continue;
      const a = Math.hypot(ny, ay * bz - az * by, ax * by - ay * bx);
      if (ny < 0.08 * a) continue;
      const art = f ? weichheit(f.getX(i)) : 0;
      if (art === HANG) hang += a / 2;
      if (bedeckt.has(art) || (art === RINDE && ny > 0.08 * a)) continue;
      // Am Polarkreis hat jede Fichte schon eine eigene weiße Haube im Modell.
      if (ausnahmen.has(farbton(r, gruen, blau)) || (name === 'polarkreis' &&
        [0x4f7f5a, 0x3f6f4f].some(hex => farbton(...lin(stil(hex))) === farbton(r, gruen, blau)))) continue;
      frei += a / 2;
    }
  }
  const wo = name + (fern ? ' fern' : ' nah');
  if (frei >= grenze) fehler.push(wo + ' ohne Schneekennung ' + frei.toFixed(2) + ' m²');
  if (/^(burg-|burgBerg|alpenGipfel|neuschwanstein|pragerBurg|herkules|erfurterDomberg|kaiserburg|festungMarienberg|heidelbergerSchloss|innsbruck)/.test(name) && hang < 3000)
    fehler.push(wo + ' hat keine durchgehende Bergwiese');
}

const stadt = createCityKit(W);
for (const kit of [stadt.landmarks, stadt.town, stadt.street, stadt.fountains, stadt.rest, stadt.terminal, stadt.modellstadt]) {
  for (const name of kit.list()) for (const fern of [false, true]) pruefe(name, kit.geo(name, fern), fern);
}
// Der Große Garten steht neben dem Brunnenplatz, außerhalb der üblichen Bausteine.
for (const winter of [false, true]) for (const lod of [0, 1]) {
  const b = new Bau({ lod });
  for (const _ of herrenhausen(b, 32, winter)) { /* in einem Zug */ }
  pruefe('Herrenhausen ' + (winter ? 'Winter' : 'Sommer'), b.done({}), lod, 0.01);
}
console.log(zahl + ' Bausteine und Stufen mit Garten');
assert.equal(fehler.length, 0, fehler.join('\n'));

// Tatsächlicher Aufbau am Ort, erst mit, dann ohne und noch einmal mit Laub.
// Die Temperatur beim Bauen bleibt gleich. Der Kalender bestimmt den Blattfall.
for (const [name, berg] of [['Schwangau', 'neuschwanstein'], ['Bacharach', 'burg-Bacharach']]) {
  const ort = places.find(p => p.name === name);
  const plan = stadt.planTown(ort, { seed: 17, len: 800 });
  const bilde = monat => {
    const tag = kalender(new Date(2026, monat - 1, 15, 12).getTime());
    const laub = Towns.prototype.laubAmOrt.call({ kalender: tag }, ort);
    const root = stadt.buildTown(plan, { laub });
    const werte = root.getObjectByName('Wahrzeichen ' + berg).levels.map(stufe => {
      let holz = 0, gruen = 0;
      stufe.object.traverse(o => {
        const f = o.geometry?.attributes.cwForm;
        if (!f) return;
        const c = o.geometry.attributes.color;
        for (let i = 0; i < f.count; i++) {
          const art = weichheit(f.getX(i));
          if (art === RINDE) holz++;
          if (art === 1 && c.getY(i) > 1.07 * Math.max(c.getX(i), c.getZ(i))) gruen++;
        }
      });
      return { holz, gruen };
    });
    stadt.release(root);
    return werte;
  };
  const sommer = bilde(7), winter = bilde(1);
  assert.deepEqual(bilde(7), sommer, name + ' bleibt nach dem Winter kahl');
  assert.equal(winter.length, 2);
  for (const [i, kahl] of winter.entries()) {
    assert.ok(kahl.holz > sommer[i].holz, name + ' im Januar ohne Äste');
    assert.ok(kahl.gruen > 0 && kahl.gruen < sommer[i].gruen * 0.6, name + ' braucht im Winter Fichten und kahle Laubbäume');
  }
}

// Am Tafelberg ist im Juli Südwinter. Die Kennung für den Hang allein
// darf dort keinen Schnee erzeugen. Das Wetter am Ort gibt die Decke vor.
await loadLandscape();
const kap = places.find(p => p.key === 'Kapstadt');
assert.equal(jahreszeit(+new Date(2028, 6, 15), kap.lat), 'winter');
assert.equal(jahreszeit(+new Date(2028, 0, 15), kap.lat), 'sommer');
for (let d = 1; d <= 366; d++) {
  const k = kalender(+new Date(2028, 0, d, 12));
  for (let los = 0; los < 10; los++) {
    assert.equal(schneedecke(gradAmOrt({ ...k, los }, kap)), 0, 'Schnee in Kapstadt an Tag ' + d);
  }
}
