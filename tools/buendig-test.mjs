// Prüfstand bündige Flächen: An keinem Wahrzeichen liegen zwei verschieden gefärbte Flächen sichtbar in derselben Ebene. Welche vorn liegt,
// entscheidet dort die Rundung, und die ändert sich mit jedem Meter der Fahrt: Die Stelle flimmert. ortsbau-test zählt Bildpunkte aus einem Blick
// und übersah schmale Streifen und alles, was man nur aus der Drohne sieht. Hier wird ohne Bild gerechnet (tools/lib/buendig.mjs), für alle
// Wahrzeichen in Nah- und Fernform. Gefunden am 30.12.2026: die Deckplatten aller Bögen und die Plattformen aller offenen Türme, zusammen an 60 Orten.
//   node tools/buendig-test.mjs [Name]
import { installDom } from './lib/fakedom.mjs';
import { flaechen } from './lib/ebenen.mjs';
import { buendig } from './lib/buendig.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { Bau } = await import('../src/world/kit/citycore.js');

const GRENZE = 0.35; // m² je Wahrzeichen und Form; darunter sind es Ecken von wenigen Zentimetern
// was bleibt: das Wasser im Auffangbecken der Kaskade steht auf der Höhe des Randes
const ERLAUBT = { wasserturmMannheim: 1.3 };
let fehler = 0;
let geprueft = 0;
const ok = (gut, text) => { geprueft++; if (!gut) { fehler++; if (fehler <= 30) console.error('FEHLER: ' + text); } };
const summe = (l) => l.reduce((s, e) => s + e.a, 0);

// Gegenprobe: ein Kasten mit einer Platte genau auf der Höhe seiner Oberkante fällt auf, 2 cm tiefer nicht; ebenso ein Feld in der Wand
for (const [tiefer, soll] of [[0, true], [0.02, false]]) {
  const b = new Bau({ lod: 0 });
  b.F.box(0, 0, 0, 4, 3, 4, 0xc0a080);
  b.F.box(0, 2.5 - tiefer, 0, 5, 0.5, 5, 0x405060);
  b.F.rect(0, 1, 2 - tiefer, 1, 1, 0x203040);
  const l = buendig(flaechen({ fixed: b.F.geometry() }));
  ok(l.some((e) => e.n[1] > 0.9) === soll, `Gegenprobe Deckplatte ${tiefer} m tiefer: ${l.length} Stellen`);
  ok(l.some((e) => e.n[2] > 0.9) === soll, `Gegenprobe Feld in der Wand ${tiefer} m tiefer: ${l.length} Stellen`);
}

// Gegenprobe (Codex, 30.12.2026): zwei verschieden gefärbte Dreiecke auf einem flach nach rechts geneigten Dach. Fläche und Mitte stimmen, sonst
// bliebe eine zu große Stelle unter der Grenze
for (const y of [0, 10]) for (const s of [-1, 1]) {
  const b = new Bau({ lod: 0 });
  const [q, t] = [Math.sqrt(0.84), y - 0.4];
  const p = s > 0 ? [[0, y, 0], [q, t, 0], [0, y, -0.8]] : [[0, y, -0.8], [-q, t, 0], [0, y, 0]];
  for (const farbe of [0xc0a080, 0x405060]) b.F.tri(...p, farbe);
  const l = buendig(flaechen({ fixed: b.F.geometry() }));
  const m = [0, 1, 2].map((k) => (p[0][k] + p[1][k] + p[2][k]) / 3);
  ok(Math.abs(summe(l) - 0.4) < 0.001 && Math.hypot(...l[0].m.map((v, k) => v - m[k])) < 0.001, `Gegenprobe schräges Dach: ${summe(l).toFixed(3)} m² bei ${l[0]?.m.map((v) => v.toFixed(2))}`);
}

const kit = createCityKit(W);
const nur = process.argv[2];
const namen = kit.landmarks.list().filter((name) => !nur || name === nur);
ok(namen.length, `Ein Wahrzeichen „${nur}“ gibt es nicht`);
for (const name of namen) {
  for (const fern of [false, true]) {
    const l = buendig(flaechen(kit.landmarks.geo(name, fern)));
    const a = summe(l);
    const wo = l.slice(0, 3).map((e) => `${e.m.map((v) => v.toFixed(2)).join('/')} (${e.a.toFixed(2)} m²)`).join(', ');
    ok(a <= (ERLAUBT[name] ?? GRENZE), `${name} (${fern ? 'fern' : 'nah'}): ${a.toFixed(2)} m² verschieden gefärbt in derselben Ebene, zum Beispiel bei ${wo}`);
    if (nur) console.log(name, fern ? 'fern' : 'nah', a.toFixed(3), 'm²', wo);
  }
}
if (fehler) { console.error(`${fehler} von ${geprueft} Prüfungen fehlgeschlagen`); process.exit(1); }
console.log(`Bündige Flächen: ${geprueft} Prüfungen grün, ${namen.length} Wahrzeichen nah und fern`);
