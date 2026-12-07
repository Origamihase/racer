// Die große Karte (src/ui/mapscreen.js) hängt sauber ein und aus, ohne Grafik: node tools/karte-test.mjs
// Wird sie eingehängt, während sie noch eingehängt ist (Gemini-Prüfauftrag 29.11.2026, O9), beendet mount() zuerst das
// alte Einhängen: Bildschleife, Horcher an Leinwand und Fenster und der Größen-Beobachter laufen danach je einmal, nicht
// doppelt; stop() lässt nichts zurück. Gezählt an einem kleinen DOM (tools/lib/fakedom.mjs), das jede Anmeldung mitschreibt.
import { node, all, ctx2d, installDom } from './lib/fakedom.mjs';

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

// Antippen eines Orts (Fehler 07.12.2026, Stand 7dc142c): Aus dem Titel geöffnet verdeckte das Feld this.pick (Startort
// wählen) die Methode pick(x, y), die den angetippten Ort sucht. Ein Tipp rief so den Startort-Wähler mit Bildpunkten auf,
// select(null) warf „reading 'key'“, jedes Bild danach „reading 'x'“ – die Ortskarte mit „Nächsten Stream hier starten“
// erschien nie. Geprüft aus dem Titel und aus der Pause: Tipp auf Fulda öffnet seine Karte, die Marken darüber zeichnen ohne Fehler, der Knopf
// ruft den Wähler mit dem Ortsnamen, ein Tipp ins Leere schließt.
const { places } = await import('../src/map/graph.js');
const { PLACE_BY_INDEX, THEMES } = await import('../src/map/mapview.js');
// nur die Zeichen über der Karte (Herzen, Auswahl): die Kacheln brauchen Path2D, das es ohne Browser nicht gibt
const marken = (k) => k.drawMarks(ctx2d(), k.viewNow(), THEMES.light);
const fulda = places.findIndex((p) => p.key === 'Fulda');
ok(fulda >= 0, 'Karte: Fulda fehlt unter den Orten');
for (const titel of [true, false]) {
  const wo = titel ? 'Titel' : 'Pause';
  const gewaehlt = [];
  const save = structuredClone(DEFAULT_SAVE);
  save.visits = { Fulda: 2 };
  const k = new MapScreen();
  const sec = lauscht(node('section'));
  k.mount(sec, { save, pick: titel ? (key) => (gewaehlt.push(key), { nav: null, home: key }) : null });
  k.w = 800;
  k.h = 600;
  k.ps = 1;
  const q = PLACE_BY_INDEX[fulda];
  k.x = q.x;
  k.y = q.y;
  k.scale = 200;
  let fehler = null;
  try {
    k.tap(400, 300, 1000);
    marken(k);
  } catch (e) {
    fehler = e;
  }
  ok(!fehler, `Karte (${wo}): Antippen von Fulda wirft (${fehler && fehler.message})`);
  ok(k.sel === fulda, `Karte (${wo}): Antippen wählt ${JSON.stringify(k.sel)} statt Fulda (${fulda})`);
  ok(gewaehlt.length === 0, `Karte (${wo}): Antippen rief den Startort-Wähler mit ${JSON.stringify(gewaehlt)}`);
  ok(!k.card.classList.contains('hidden') && k.card.textContent.includes('Fulda'), `Karte (${wo}): Ortskarte von Fulda nicht offen`);
  const knopf = all(k.card).find((n) => n.tag === 'button' && n.className.includes('mc-pick'));
  if (titel) {
    ok(!!knopf, 'Karte (Titel): besuchter Ort ohne Knopf „Nächsten Stream hier starten“');
    const klick = knopf && [...live.entries()].find(([, t]) => t === knopf);
    if (klick) klick[0]();
    ok(gewaehlt.length === 1 && gewaehlt[0] === 'Fulda', `Karte (Titel): Knopf wählt ${JSON.stringify(gewaehlt)} statt Fulda`);
  } else ok(!knopf, 'Karte (Pause): Startort-Knopf in der Pause');
  k.tap(5, 5, 5000);
  ok(k.sel === -1 && k.card.classList.contains('hidden'), `Karte (${wo}): Tipp ins Leere lässt ${JSON.stringify(k.sel)} gewählt`);
  for (const falsch of [null, undefined, 'Fulda', 1e9]) k.select(falsch);
  ok(k.sel === -1, `Karte (${wo}): select mit ungültigem Wert behält ${JSON.stringify(k.sel)}`);
  marken(k);
  k.stop();
}

if (fails) {
  console.error(`karte-test: ${fails} von ${checks} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
console.log(`karte-test: ok (${checks} Prüfungen: einhängen ${JSON.stringify(eins)}, zweimal eingehängt gleich, ausgehängt nichts übrig, Antippen aus Titel und Pause)`);
