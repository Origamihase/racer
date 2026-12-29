// Prüfstand „Leinwand der Schilder“ (#549, 29.12.2026): Ein Schild, das während der Fahrt entsteht, liegt auf einer Leinwand
// im Hauptspeicher (schrift.js schildLeinwand). Eine auf der Grafikkarte liest Chromium für eine sRGB-Textur erst zurück:
// Auf dem Laptop des Eigentümers kostete eine neue Autobahntafel so 10 ms statt 4, und das Bild wurde zu lang.
// Fährt mit der ganzen Welt (ohne Grafik) durch mehrere Orte und sieht sich jede Leinwand an, die dabei zur Textur wird.
// node tools/schildleinwand-test.mjs
import { makeWorld, THREE, G } from './lib/xxlwelt.mjs';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  console.error('  FEHLER: ' + msg);
};
Error.stackTraceLimit = 40;

// Jede neue Leinwand merkt sich, wie ihr Stift zuerst verlangt wurde (das legt ihre Art fest) und wer sie anlegte
const blaetter = [];
let fahrt = '';
const createElement = document.createElement;
document.createElement = (tag) => {
  const n = createElement(tag);
  if (tag !== 'canvas' || !fahrt) return n;
  const { getContext } = n;
  const b = { n, fahrt, art: null, wer: new Error().stack.split('\n').map((z) => /src\/(.*?):\d+:\d+/.exec(z)?.[1]).filter((f) => f && f !== 'schrift.js') };
  blaetter.push(b);
  n.getContext = (typ, o) => {
    b.art ??= o?.willReadFrequently ? 'speicher' : 'karte';
    return getContext(typ, o);
  };
  return n;
};

const W = makeWorld({ traffic: true, gegen: true });
for (const [ort, m] of [['Hanau', 1600], ['Eisenach', 1600], ['Berlin', 1200], ['London', 1200]]) {
  fahrt = '';
  const p = G.places.find((x) => x.name === ort);
  ok(p, `${ort} fehlt auf der Karte`);
  if (!p) continue;
  W.start(p);
  W.step(40, 30);
  fahrt = ort;
  for (let s = 0; s < m; s += 1.5) W.step(1.5, 30);
}
// (kleine wie die Kilometertafeln kosten auf beiden Wegen wenig, zählen aber mit: Sie kommen am häufigsten)
const gezaehlt = blaetter.filter((b) => b.art);
ok(gezaehlt.some((b) => b.wer[0] === 'world/xxl/signs.js'), 'keine Tafel aus world/xxl/signs.js in der Fahrt');
const langsam = gezaehlt.filter((b) => b.art === 'karte');
const wo = new Map();
for (const b of langsam) wo.set(`${b.wer[0]} (${b.n.width} × ${b.n.height}, ${b.fahrt})`, 1);
ok(gezaehlt.length >= 10, `nur ${gezaehlt.length} Leinwände in der Fahrt`);
ok(!langsam.length, `${langsam.length} von ${gezaehlt.length} Leinwänden liegen auf der Grafikkarte (schrift.js schildLeinwand nehmen): ${[...wo.keys()].join(', ')}`);
void THREE;

if (fails) {
  console.error(`schildleinwand-test: ${fails} von ${checks} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
console.log(`schildleinwand-test: alles grün (${gezaehlt.length} Leinwände auf 5,6 km Fahrt, alle im Hauptspeicher)`);
