// Beim Ankommen erkennt der Fahrer den Hauptbrunnen als Brunnen (Durchsicht aller Orte, 30.12.2026): An 60 kleinen
// Brunnen war aus dem Wagen kein Wasser zu sehen. Der Aufbau zeigte dem Fahrer die Seite oder den Rücken, das Wasser lag tief
// im Trog, ein Kasten, ein Zaun oder ein Baum stand davor. Ohne Grafik, an der Geometrie des Spiels, gesehen vom Auge des
// Fahrers (tools/lib/brunnenblick.mjs) 19 m vor dem Brunnen, an jedem Ort:
//   1. Im Bild sind genug Punkte Wasser (1 Punkt: rund 9 × 9 cm) und genug Punkte Aufbau über 0,3 m.
//   2. Die umgebauten Brunnen behalten, was sie gewonnen haben (AK, für L bis Z tools/lib/brunnenwagen-lz.mjs).
//   3. Jede Ausnahme hat einen Grund und ist noch nötig. Wo man das Wasser erst beim Halt sieht, ist es dort auch zu sehen.
//   4. Gegenprobe: Hinter einer Wand oder mit dem Rücken zum Wagen zählt die Messung kein Wasser.
import { existsSync } from 'node:fs';
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { places } = await import('../src/map/graph.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { passOf } = await import('../src/world/kit/brunnenpass.js');
const { sichtbar, vomWagen } = await import('./lib/brunnenblick.mjs');

const FERN = 19; // m vor dem Brunnen
const HALT = 3;
const WASSER = 8; // Bildpunkte, so viel sieht man auch an einem Brunnen mit hohem Rand von seinen Strahlen
const WASSER_HALT = 40;
const AUFBAU = 100;

// So viel Wasser zeigen die umgebauten Brunnen mindestens (drei Viertel des Gemessenen)
const AK = {
  Adeje: 33, 'Bochum - Wattenscheid': 96, 'Borken (Hessen)': 51, Borrassà: 72, Branham: 37, Burghaun: 55, Calella: 99,
  'Clausthal-Zellerfeld': 82, Dassow: 30, Dautphetal: 48, Diemelsee: 102, Elend: 33, Gelbensande: 22, Grindelwald: 43,
  Großpösna: 84, Hagen: 37, Halhjem: 96, Hameln: 60, Hammersbach: 34, Haunetal: 43, Haverslev: 81, Helgoland: 30,
  Hellesylt: 65, Hemmoor: 30, Hodenhagen: 60, 'Kajaanin seutukunta': 195, Kappeln: 100, Katowice: 46, Kehrig: 34, Kiel: 78,
  Kirchheim: 30, Köckern: 81,
};
// (die Orte L bis Z misst ihre eigene Datei, solange beide Hälften getrennt entstehen)
const lz = new URL('./lib/brunnenwagen-lz.mjs', import.meta.url);
const LZ = existsSync(lz) ? (await import(lz)).LZ : null;

const SCHACHT = 'gemauerter Ziehbrunnen wie auf dem Foto: Das Wasser steht tief im Schacht';
const RAND = 'hoher Rand wie auf dem Foto: Das Wasser sieht man erst beim Halt';
// Hier sieht man vom Wagen aus kein Wasser
const TROCKEN = {
  Aschaffenburg: SCHACHT, Auerswalde: SCHACHT, Bispingen: SCHACHT, 'Eltville am Rhein': SCHACHT, Erlensee: SCHACHT,
  Friedrichstadt: SCHACHT, Hanau: SCHACHT, Herford: SCHACHT, Königsbrunn: SCHACHT,
  Dettenheim: 'Rundschacht mit Rad und Kette, das Wasser steht tief darin',
  'Bischofsheim in der Rhön': 'Kasten aus Eisenplatten, höher als das Auge des Fahrers (Foto)',
  Feldkirch: 'Schale über Augenhöhe (Foto)',
  Fulda: 'Schale über Augenhöhe (Foto)',
};
// Hier sieht man es erst beim Halt
const ERST_BEIM_HALT = {
  'Bad Arolsen': RAND, 'Bad Sassendorf': RAND, 'Bad Soden-Salmünster': RAND, Birx: RAND, 'Freiburg im Breisgau': RAND, Konstanz: RAND,
  'Bad Homburg vor der Höhe': 'die Quelle liegt zwischen den Säulen des Tempels (Foto)',
  'Bad Salzig': 'die Quelle läuft in der Nische zwischen Wänden aus Schiefer (Foto)',
  'Bad Salzschlirf': 'das Wasser läuft in der Nische der Fliesenwand (Foto)',
  'Bad Vilbel': 'der Sprudel liegt zwischen den Säulen des Tempels (Foto)',
  Eichenzell: 'dünne Strahlen aus den Köpfen (Foto)',
};
// Düsen im Pflaster, einen Aufbau gibt es nicht
const FLACH = { Amsterdam: 'Düsen im Pflaster', Büsum: 'Düsen im Pflaster', Dinxperlo: 'niedrige Düsen neben dem Grenzstein' };

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (c) return;
  fails++;
  if (fails <= 60) console.error('FEHLER: ' + msg);
};

const kit = createCityKit(W).fountains;
const brunnen = (p) => {
  const pass = passOf(p);
  return kit.geo(kit.ortsbrunnen(pass, p.key) ?? pass.kind);
};
const vonAbisK = (key) => key[0] <= 'K'; // (Èze und Örebro stehen hinter Z)

let gemessen = 0;
for (const p of places) {
  const soll = vonAbisK(p.key) ? AK[p.key] : LZ?.[p.key];
  if (!vonAbisK(p.key) && soll === undefined) continue;
  gemessen++;
  const g = brunnen(p);
  const [wasser, aufbau] = sichtbar(g, vomWagen(p, FERN));
  if (soll !== undefined) ok(wasser >= soll, `${p.key}: ${wasser} Punkte Wasser aus ${FERN} m, nach dem Umbau waren es mehr als ${soll}`);
  if (!vonAbisK(p.key)) continue;
  const grund = TROCKEN[p.key] ?? ERST_BEIM_HALT[p.key];
  if (grund) ok(wasser < WASSER, `${p.key}: ${wasser} Punkte Wasser aus ${FERN} m, die Ausnahme („${grund}“) ist nicht mehr nötig`);
  else ok(wasser >= WASSER, `${p.key}: nur ${wasser} Punkte Wasser aus ${FERN} m (mindestens ${WASSER})`);
  if (ERST_BEIM_HALT[p.key]) {
    const nah = sichtbar(g, vomWagen(p, HALT))[0];
    ok(nah >= WASSER_HALT, `${p.key}: auch beim Halt nur ${nah} Punkte Wasser (mindestens ${WASSER_HALT})`);
  }
  if (FLACH[p.key]) ok(aufbau < AUFBAU, `${p.key}: ${aufbau} Punkte Aufbau, die Ausnahme („${FLACH[p.key]}“) ist nicht mehr nötig`);
  else ok(aufbau >= AUFBAU, `${p.key}: vom Aufbau sieht man nur ${aufbau} Punkte (mindestens ${AUFBAU})`);
}

// Jeder Name in den Listen ist ein Ort, und keiner steht in zweien, die sich widersprechen
const orte = new Set(places.map((p) => p.key));
for (const [liste, name] of [[AK, 'AK'], [LZ ?? {}, 'LZ'], [TROCKEN, 'TROCKEN'], [ERST_BEIM_HALT, 'ERST_BEIM_HALT'], [FLACH, 'FLACH']]) {
  for (const key of Object.keys(liste)) ok(orte.has(key), `${key} (${name}) ist kein Ort der Karte`);
}
for (const key of Object.keys(TROCKEN)) ok(!ERST_BEIM_HALT[key] && !AK[key], `${key}: zwei Listen widersprechen sich`);

// Gegenprobe: dieselbe Messung an einem Brunnen, dessen Wasser verdeckt oder abgewandt ist
{
  const kiel = places.find((p) => p.key === 'Kiel');
  const g = brunnen(kiel);
  const auge = vomWagen(kiel, FERN);
  const [x, , z] = auge;
  const l = Math.hypot(x, z);
  const [a, b] = [(x / l) * 4, (z / l) * 4]; // 4 m vor dem Brunnen, quer zum Blick
  const [q, r] = [(z / l) * 5, (-x / l) * 5];
  const ecken = [[a - q, 0, b - r], [a + q, 0, b + r], [a + q, 4, b + r], [a - q, 4, b - r]];
  const wand = { attributes: { position: { array: new Float32Array([0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2].flatMap((i) => ecken[i])) } } };
  ok(sichtbar({ ...g, wand }, auge)[0] === 0, 'Gegenprobe: Durch eine Wand vor dem Brunnen ist Wasser zu sehen');
  const hinten = sichtbar(g, [-x, auge[1], -z])[0];
  ok(hinten < AK.Kiel / 2, `Gegenprobe: Die Wand in Kiel zeigt auch von hinten Wasser (${hinten} Punkte)`);
}

console.log(`${checks} Prüfungen, ${fails} Fehler (${gemessen} Brunnen aus ${FERN} m${LZ ? '' : ', L bis Z ohne Mindestwerte'})`);
process.exit(fails ? 1 : 0);
