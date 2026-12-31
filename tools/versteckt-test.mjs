// Prüfstand Versteckt: Kein Teil eines Wahrzeichens, Hauses oder Bausteins steckt so in einem anderen, dass man es von nirgends sieht.
// Gefunden am 31.12.2026 (Code-Audit 11, Runde 84): In Bad Windsheim lagen die Zeiger beider Uhren hinter dem Zifferblatt, am Eckturm in München steckte die
// goldene Kugel in ihrer Spitze, die dunklen Bögen in Münster lagen hinter der eigenen Rückwand, und der grüne Pfeil über den Spuren am Terminal schaute in
// seinen Kasten. Auf keinem Bild fiel das auf: Es sieht nichts kaputt aus, es fehlt nur etwas.
//   node tools/versteckt-test.mjs [Name]
import { installDom } from './lib/fakedom.mjs';
import { merken, versteckt } from './lib/versteckt.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { Bau } = await import('../src/world/kit/citycore.js');
merken(Bau);

// Hier darf etwas verdeckt sein (Zahl der Zeilen): Wände, Fenster und Sockel, vor denen in diesem einen Ort ein Nachbar, eine Bastion oder eine Blende steht,
// die Rückseite eines Giebels unter dem Dach, der Kern einer Figur oder eines Koffers und Halter, die ganz zwischen Schild und Wand liegen
const VERDECKT = {
  herkules: 1, 'platz-Bad Vilbel': 1, 'platz-Basel': 2, 'platz-Berchtesgaden': 1, 'platz-Binz': 1, 'hinten-Graz': 1, 'platz-Hilpoltstein': 1, 'platz-Monheim': 1,
  'platz-Narbonne': 2, 'platz-Teplice': 1, 'platz-Wetzlar': 1, 'platz-Würzburg': 1, flughafen: 1, 'platz-Bad Hersfeld': 4, 'platz-Feldkirch': 1, 'platz-Genf': 1,
  'platz-Graz': 1, 'platz-Heidelberg': 1, 'platz-Hermeskeil': 1, 'platz-Ludwigshafen': 4, 'platz-München': 1, 'platz-Neuwied': 1, 'platz-Rendsburg': 1,
  'platz-Salzburg': 2, 'platz-Schweinfurt': 2, 'platz-Wüstenrot': 1,
  oldTownRow: 3, 'shopToys-platz': 1, 'shopToys-kai': 1, 'shopToys-kai-platz': 1, 'cinema@kino-gross': 1, 'shopBakery@gruenderzeit-gross': 1,
  'shopIce@barock-gross': 1, 'townHouse2@barock-gross': 1, 'shopBakery@schiefer-gross': 1, 'shopDoner@schiefer-gross': 1, 'shopCafe@schiefer-gross': 1,
  doppelinterview: 1, flugpizza: 1, boxrucksack: 1, pollerlift: 1, salamischachtel: 2, dinoschild: 1,
  'fountainPond~3': 1, 'fountainPond~6': 1, 'fountainPond~7': 1, fountainOrigin: 1, fountainPump: 1, faehre_bug: 1,
  parkingGarage: 1, // (steht in keinem Ort)
};

let fehler = 0;
let geprueft = 0;
const ok = (gut, text) => { geprueft++; if (!gut) { fehler++; if (fehler <= 40) console.error('FEHLER: ' + text); } };

// Gegenprobe: jedes Teil in einer eigenen Zeile, denn gezählt werden Zeilen
const [STEIN, GOLD] = [0xc0a080, 0xe0b040];
const PFEIL = [[-0.3, 1.5], [0, 1.1], [0.3, 1.5]];
const bau = (fn) => {
  const b = new Bau({ lod: 0 });
  fn(b.F);
  return versteckt(b.done({ w: 1, d: 1, h: 1 })).length;
};
const turm = (F, y) => {
  F.frust(0, 0, 0, 2, 2, 0.02, 0.02, 4, STEIN);
  F.ball(0, y, 0, 0.1, GOLD);
};
const uhr = (F, z) => {
  F.box(0, 0, -0.5, 2, 3, 1, STEIN);
  F.disc(0, 2, 0.03, 0.6, GOLD);
  F.rect(0, 1.95, z, 0.5, 0.1, STEIN);
};
const kasten = (F, ecken) => {
  F.box(0, 0, -0.5, 2, 3, 1, STEIN);
  F.poly(ecken.map(([x, y]) => [x, y, 0.02]), GOLD);
};
for (const [was, fn, soll] of [
  ['eine Kugel in der eigenen Spitze', (F) => turm(F, 2.5), 1],
  ['eine Kugel auf der Spitze', (F) => turm(F, 4), 0],
  ['Zeiger hinter dem Zifferblatt', (F) => uhr(F, 0.02), 1],
  ['Zeiger davor', (F) => uhr(F, 0.05), 0],
  ['ein Pfeil, der in seinen Kasten schaut', (F) => kasten(F, [...PFEIL].reverse()), 1],
  ['ein Pfeil, der nach vorn schaut', (F) => kasten(F, PFEIL), 0],
  // (auf dem unteren Deckel steht das nächste Geschoss, unter dem oberen liegt es auf)
  ['zwei Deckel aufeinander', (F) => {
    F.box(0, 0, 0, 2, 3, 2, STEIN, { skip: 't' });
    F.disc(0, 3, 0, 0.9, STEIN, { up: true });
    F.box(0, 3, 0, 2, 3, 2, STEIN);
  }, 0],
  ['das Ende eines Rohrs im Nachbarn', (F) => {
    F.box(0, 0, 0, 2, 3, 2, STEIN);
    F.ball(0, 1.5, 0.9, 0.03, GOLD);
  }, 0],
]) ok(bau(fn) === soll, `Gegenprobe ${was}: ${bau(fn)} statt ${soll} versteckte Teile`);

const kit = createCityKit(W);
const nur = process.argv[2];
let n = 0;
const unbenutzt = new Set(Object.keys(VERDECKT));
for (const art of ['landmarks', 'town', 'street', 'fountains', 'people', 'rest', 'modellstadt', 'terminal']) for (const name of kit[art].list()) {
  // von den Hausvarianten die Grundform jedes Stils
  if (nur ? name !== nur : name.includes('@') && !/@[a-z0-9]+(-gross)?$/.test(name)) continue;
  const geos = kit[art].geo(name, false);
  if (!geos) continue;
  n++;
  const weg = versteckt(geos);
  const darf = VERDECKT[name] ?? 0;
  if (weg.length) unbenutzt.delete(name);
  const ort = ({ gross, lo, hi, wer }) => `${gross.toFixed(2)} m² bei ${lo.map((v, k) => ((v + hi[k]) / 2).toFixed(1)).join('/')} m (${wer.split(' < ').slice(0, 2).join(' aus ')})`;
  ok(weg.length <= darf, `${name}: ${weg.length} Teile sieht man von nirgends${darf ? ` (${darf} sind bekannt)` : ''}, das größte ${weg.length ? ort(weg[0]) : ''}`);
  if (nur) console.log(name, weg.map(ort).join(', ') || 'alles ist zu sehen');
}
ok(n, `Einen Baustein „${nur}“ gibt es nicht`);
if (!nur) for (const name of unbenutzt) ok(false, `${name} braucht keine Ausnahme mehr`);
if (fehler) { console.error(`${fehler} von ${geprueft} Prüfungen fehlgeschlagen`); process.exit(1); }
console.log(`Versteckt: ${geprueft} Prüfungen grün, ${n} Bausteine`);
