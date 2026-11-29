// Die große Karte (src/ui/mapscreen.js) hängt sauber ein und aus, ohne Grafik: node tools/karte-test.mjs
// Wird sie eingehängt, während sie noch eingehängt ist (Gemini-Prüfauftrag 29.11.2026, O9), beendet mount() zuerst das
// alte Einhängen: Bildschleife, Horcher an Leinwand und Fenster und der Größen-Beobachter laufen danach je einmal, nicht
// doppelt; stop() lässt nichts zurück. Gezählt an einem kleinen DOM (tools/lib/fakedom.mjs), das jede Anmeldung mitschreibt.
import { node, installDom } from './lib/fakedom.mjs';

let checks = 0;
let fails = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};

installDom();
const live = new Map(); // Horcher → Ziel
const rafs = new Set();
let rafNr = 0;
const obs = new Set();
const lauscht = (t) => {
  t.addEventListener = (e, f) => live.set(f, t);
  t.removeEventListener = (e, f) => live.delete(f);
  return t;
};
const make = document.createElement;
document.createElement = (tag) => {
  const n = lauscht(make(tag));
  n.getBoundingClientRect = () => ({ width: 0, height: 0 });
  return n;
};
globalThis.window = lauscht(globalThis.window || {});
globalThis.matchMedia = () => ({ matches: false });
globalThis.requestAnimationFrame = () => (rafs.add(++rafNr), rafNr);
globalThis.cancelAnimationFrame = (id) => rafs.delete(id);
globalThis.ResizeObserver = class {
  observe() {
    obs.add(this);
  }
  disconnect() {
    obs.delete(this);
  }
};
const { MapScreen } = await import('../src/ui/mapscreen.js');
const { DEFAULT_SAVE } = await import('../src/save.js');

// Horcher an Fenster und Leinwand (die Knöpfe verschwinden mit ihrem Abschnitt), Bildschleifen, Beobachter
const stand = () => ({ horcher: [...live.values()].filter((t) => t === window || t.tag === 'canvas').length, schleifen: rafs.size, beobachter: obs.size });
const m = new MapScreen();
const d = { save: structuredClone(DEFAULT_SAVE) };
m.mount(lauscht(node('section')), d);
const eins = stand();
ok(eins.horcher > 0 && eins.schleifen === 1 && eins.beobachter === 1, `Karte: nach dem Einhängen ${JSON.stringify(eins)}`);
m.mount(lauscht(node('section')), d);
const zwei = stand();
ok(JSON.stringify(zwei) === JSON.stringify(eins), `Karte: zweimal eingehängt läuft alles doppelt (${JSON.stringify(zwei)} statt ${JSON.stringify(eins)})`);
m.stop();
const aus = stand();
ok(aus.horcher === 0 && aus.schleifen === 0 && aus.beobachter === 0, `Karte: nach stop() bleibt etwas zurück (${JSON.stringify(aus)})`);
m.stop();
ok(JSON.stringify(stand()) === JSON.stringify(aus), 'Karte: ein zweites stop() wirft oder ändert etwas');

if (fails) {
  console.error(`karte-test: ${fails} von ${checks} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
console.log(`karte-test: ok (${checks} Prüfungen: einhängen ${JSON.stringify(eins)}, zweimal eingehängt gleich, ausgehängt nichts übrig)`);
