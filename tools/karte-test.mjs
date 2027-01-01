// Die große Karte (src/ui/mapscreen.js) hängt sauber ein und aus, ohne Grafik: node tools/karte-test.mjs
// Wird sie eingehängt, während sie noch eingehängt ist (Gemini-Prüfauftrag 29.11.2026, O9), beendet mount() zuerst das
// alte Einhängen: Bildschleife, Horcher an Leinwand und Fenster und der Größen-Beobachter laufen danach je einmal, nicht
// doppelt; stop() lässt nichts zurück. Gezählt an einem kleinen DOM (tools/lib/fakedom.mjs), das jede Anmeldung mitschreibt.
// Die Ortskarte nennt den Weg wie das Navi nach einem Gebot, samt Überfahrten (Audit 8, Befund N1; 17.12.2026).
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
const ereignis = new WeakMap();
const rafs = new Set();
let rafNr = 0;
const obs = new Set();
const lauscht = (t) => {
  t.addEventListener = (e, f) => {
    ereignis.set(f, e);
    live.set(f, t);
  };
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
// (gezählt über dem Stand nach dem Laden der Module: Wer ein Modul lädt, das beim Laden einen dauerhaften Horcher am Fenster
// anlegt – der Fehlerkasten für 'error' und 'unhandledrejection' –, hat damit nichts der Karte; Audit 9, 17.12.2026)
const basis = [...live.values()].filter((t) => t === window).length;
const stand = () => ({ horcher: [...live.values()].filter((t) => t === window || t.tag === 'canvas').length - basis, schleifen: rafs.size, beobachter: obs.size });
const m = new MapScreen();
const d = { save: structuredClone(DEFAULT_SAVE) };
m.mount(lauscht(node('section')), d);
const eins = stand();
ok(eins.horcher > 0 && eins.schleifen === 1 && eins.beobachter === 1, `Karte: nach dem Einhängen ${JSON.stringify(eins)}`);
m.mount(lauscht(node('section')), d);
const zwei = stand();
ok(JSON.stringify(zwei) === JSON.stringify(eins), `Karte: zweimal eingehängt läuft alles doppelt (${JSON.stringify(zwei)} statt ${JSON.stringify(eins)})`);
// Geht der Kontakt ohne pointerup verloren, darf er beim nächsten Ziehen nicht als zweiter Finger zählen.
for (const [ziel, art] of [[m.canvas, 'lostpointercapture'], [window, 'blur']]) {
  m.pointers.set(1, {});
  for (const [f, t] of live) if (t === ziel && ereignis.get(f) === art) f({ pointerId: 1 });
  ok(m.pointers.size === 0, 'Karte: nach ' + art + ' bleibt ein Finger hängen');
}
m.stop();
const aus = stand();
ok(aus.horcher === 0 && aus.schleifen === 0 && aus.beobachter === 0, `Karte: nach stop() bleibt etwas zurück (${JSON.stringify(aus)})`);
m.stop();
ok(JSON.stringify(stand()) === JSON.stringify(aus), 'Karte: ein zweites stop() wirft oder ändert etwas');

// Nach einem Fingerwechsel beim Zoomen gilt das neue Paar. Ein unveränderter
// Berührungspunkt darf weder Maßstab noch Kartenmitte springen lassen.
for (const abbruch of [false, true]) {
  const k = new MapScreen();
  k.canvas = { getBoundingClientRect: () => ({ left: 0, top: 0 }) };
  k.w = 640;
  k.h = 360;
  const finger = (pointerId, clientX) => ({ pointerId, clientX, clientY: 180, preventDefault() {} });
  k.down(finger(1, 100));
  k.down(finger(2, 200));
  k.down(finger(3, 500));
  const { scale, x, y } = k;
  k.up(finger(1, 100), abbruch);
  k.move(finger(2, 200));
  ok(k.scale === scale && k.x === x && k.y === y, 'Karte springt beim Fingerwechsel, Abbruch ' + abbruch);
  k.move(finger(2, 50));
  ok(k.scale === scale * 1.5, 'Karte zoomt mit dem alten Abstand weiter');
  k.up(finger(2, 50));
  k.move(finger(3, 475));
  k.move(finger(3, 450));
  k.up(finger(3, 450), abbruch);
  ok(abbruch ? k.vel[0] === 0 : k.vel[0] < 0, 'Karte: falscher Schwung nach ' + (abbruch ? 'Abbruch' : 'Loslassen'));
}

// Antippen eines Orts (Fehler 07.12.2026, Stand 7dc142c): Aus dem Titel geöffnet verdeckte das Feld this.pick (Startort
// wählen) die Methode pick(x, y), die den angetippten Ort sucht. Ein Tipp rief so den Startort-Wähler mit Bildpunkten auf,
// select(null) warf „reading 'key'“, jedes Bild danach „reading 'x'“ – die Ortskarte mit „Nächsten Stream hier starten“
// erschien nie. Geprüft aus dem Titel und aus der Pause: Tipp auf Fulda öffnet seine Karte, die Marken darüber zeichnen ohne Fehler, der Knopf
// ruft den Wähler mit dem Ortsnamen, ein Tipp ins Leere schließt.
const { places } = await import('../src/map/graph.js');
const { startName: startNameVon } = await import('../src/game/starts.js');
const { visitLine } = await import('../src/ui/mapscreen.js');
const { fmtOdo } = await import('../src/map/navroute.js');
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

// Weg auf der Ortskarte (Audit 8, Befund N1, 16.12.2026): Die Karte nannte die günstigste Route samt Fähre, Autozug
// und Luftfracht, geschätzt über den Kartengraphen – „Straßenweg“ auch zu Inseln und nach Übersee, und per Straße
// erreichbare Orte bekamen eine andere Zahl als im Navi (Béziers ab Erlensee 2.050 statt 1.139 km: das Navi flog über
// Palma). Seit die Gebote übersetzen (17.12.2026) gilt für jeden Ort: dieselbe Zahl wie im Navi nach einem Gebot auf
// ihn (navi.js overbid nach der ersten Runde: setTarget(place, false), dann reach), dazu jede Überfahrt auf dem Weg
// („mit der Fähre“, „mit dem Autozug“, „durch den Eurotunnel“, „per Luftfracht“), „Straßenweg“ nur ohne Überfahrt,
// „Du bist hier“ im eigenen Ort. Geprüft aus dem Titel mehrerer Startorte (die Fahrt steht im Startort; mit dem Navi
// wie in main.js und ohne), mitten in einer Fahrt (Pause) und für eine Auswahl von Orten über die ganze Liste.
const weg = { orte: 0, ueber: 0, zahlen: 0, flug: 0 };
{
  const { Trip, J } = await import('../src/game/trip.js');
  const { startNode, startPlace, startName } = await import('../src/game/starts.js');
  const { fmtKm } = await import('../src/map/navroute.js');
  const { deRoad } = await import('../src/map/graph.js');
  const name = (n) => places.findIndex((p) => p.name === n);
  const AUSWAHL = [...new Set([...['Béziers', 'Adeje', 'Anaheim', 'Barcelona', 'London', 'Hamburg', 'Detroit', 'Fulda', 'Helgoland', 'Sylt', 'Dublin', 'New York City'].map(name), ...places.map((p, i) => i).filter((i) => i % 23 === 5)])];
  ok(AUSWAHL.every((i) => i >= 0), 'Weg: ein Ort der Auswahl fehlt');
  /** Was die Ortskarte von Ort i über den Weg sagt (Zeile „Weg“), oder null. */
  const zeile = (k, i) => {
    k.select(i);
    const r = all(k.card).find((n) => /^mc-row\b/.test(n.className) && /\bmc-weg\b/.test(n.className));
    return r ? r.kids[1].textContent : null;
  };
  const WIE = { Fähre: 'mit der Fähre', Autozug: 'mit dem Autozug', Eurotunnel: 'durch den Eurotunnel', Luftfracht: 'per Luftfracht' };
  /** Was dort stehen muss: Zahl und Überfahrten des Navis nach einem Gebot auf i (gebot: rechnet sie, darf die Fahrt ändern). */
  const soll = (i, hier, gebot, ab) => {
    if (i === hier) return 'Du bist hier';
    const { km, ueber } = gebot(i);
    if (!ueber.length) return `${fmtKm(km)} Straßenweg ${ab}`;
    weg.ueber++;
    if (ueber.some((sec) => sec.transit === 'flug')) weg.flug++;
    return `${fmtKm(km)} ${ab}, ${[...new Set(ueber.map((sec) => WIE[deRoad(sec.de).label]))].join(' und ')}`;
  };
  const vergleiche = (wo, k, hier, gebot, ab) => {
    const falsch = [];
    for (const i of AUSWAHL) {
      const ist = zeile(k, i);
      const s = soll(i, hier, gebot, ab);
      weg.orte++;
      if (s !== 'Du bist hier') weg.zahlen++;
      if (ist !== s) falsch.push(`${places[i].name}: Karte „${ist}“, Navi „${s}“`);
    }
    ok(!falsch.length, `Weg (${wo}): ${falsch.length} von ${AUSWAHL.length} Orten anders als im Navi:\n    ${falsch.slice(0, 8).join('\n    ')}`);
  };
  for (const id of ['Erlensee', 'Kopenhagen', 'Chicago', 'London']) {
    const neu = () => new Trip({ start: startNode(id), place: startPlace(id) });
    const nachGebot = (i) => {
      const t = neu();
      t.setTarget(i, false);
      return { km: t.reach().km, ueber: t.ueberfahrten() };
    };
    // aus dem Titel, mit dem Navi der Titel-Fahrt (main.js: nav: xxlNav) …
    const k = new MapScreen();
    k.mount(lauscht(node('section')), { save: structuredClone(DEFAULT_SAVE), nav: { trip: neu() }, home: id });
    vergleiche(`Titel ${id}`, k, startPlace(id), nachGebot, 'von hier');
    k.stop();
    // … und ohne Navi (die Karte misst dann selbst ab dem Startort)
    const o = new MapScreen();
    o.mount(lauscht(node('section')), { save: structuredClone(DEFAULT_SAVE), home: id });
    vergleiche(`ohne Navi ${id}`, o, startPlace(id), nachGebot, 'ab ' + startName(id));
    // ein paar Wege in Worten (ab Erlensee: so, wie der Spieler sie aus dem Titel sieht)
    if (id === 'Erlensee') {
      const ab = 'ab ' + startName(id);
      for (const [ort, teil] of [['New York City', ', per Luftfracht'], ['Helgoland', ', mit der Fähre'], ['Sylt', ', mit dem Autozug'], ['London', ', durch den Eurotunnel'], ['Dublin', ', durch den Eurotunnel und mit der Fähre'], ['Béziers', ' Straßenweg '], ['Barcelona', ' Straßenweg ']]) {
        const z = zeile(o, name(ort)) || '';
        ok(z.includes(teil) && z.endsWith(teil.trim() === 'Straßenweg' ? ab : teil), `Weg ab Erlensee nach ${ort}: „${z}“ (erwartet „…${teil}…“)`);
      }
    }
    o.stop();
  }
  // mitten in einer Fahrt (Pause): Ziel Würzburg, 60 km gefahren; das Gebot geht hier auf die Fahrt selbst
  const trip = new Trip({ start: startNode('Erlensee'), place: startPlace('Erlensee') });
  trip.setTarget(name('Würzburg'), true);
  let x = J.L0;
  for (const ende = trip.s + 60000; trip.s < ende; ) {
    const s = trip.s + 5;
    const sec = trip.section;
    if (sec.kind === 'ab') {
      const f = sec.fork;
      if (f && !f.taken && f.s - s < J.decel - 20) x = f.forced || trip.planFor(f) === 'exit' ? J.L0 : 5.625;
      else if (s - sec.s0 > J.accel) x = 5.625;
    } else x = J.L0;
    const p0 = trip.profile(s);
    trip.update(s, Math.min(Math.max(x, p0.xmin), p0.xmax));
  }
  ok(trip.section.kind !== 'stadt', `Weg: Prüfstand steht nach 60 km in einem Ort (${trip.section.kind})`);
  const k = new MapScreen();
  k.mount(lauscht(node('section')), { save: structuredClone(DEFAULT_SAVE), nav: { trip } });
  vergleiche('Pause, unterwegs nach Würzburg', k, -1, (i) => (trip.setTarget(i, false), { km: trip.reach().km, ueber: trip.ueberfahrten() }), 'von hier');
  k.stop();
  // … und kurz vor dem Navi-Ziel, noch nicht im Ort (Rampe, Zubringer): die Zahl des Navis, nicht „Du bist hier“ (Code-Audit
  // 11 R41-W2: Unter 1 km hieß es dort schon „Du bist hier“, auf der Rampe der Ausfahrt Hanau neben „1000 m“ im Navi)
  {
    const t = new Trip({ start: startNode('Erlensee'), place: startPlace('Erlensee') });
    const hanau = name('Hanau');
    t.setTarget(hanau, false);
    let vx = J.L0;
    const falsch = [];
    let n = 0;
    const kk = new MapScreen();
    kk.mount(lauscht(node('section')), { save: structuredClone(DEFAULT_SAVE), nav: { trip: t } });
    while (t.target === hanau && t.s < 40000) {
      const s = t.s + 5;
      const sec = t.section;
      if (sec.kind === 'ab') {
        const f = sec.fork;
        if (f && !f.taken && f.s - s < J.decel - 20) vx = f.forced || t.planFor(f) === 'exit' ? J.L0 : 5.625;
        else if (s - sec.s0 > J.accel) vx = 5.625;
      } else vx = J.L0;
      const p0 = t.profile(s);
      t.update(s, Math.min(Math.max(vx, p0.xmin), p0.xmax));
      const c = t.section;
      if (t.target !== hanau || (c.kind === 'stadt' && c.place === hanau) || t.reach().km > 2 || Math.round(t.s) % 50 > 4) continue;
      n++;
      const ist = zeile(kk, hanau);
      const s2 = `${fmtKm(t.reach().km)} Straßenweg von hier`;
      if (ist !== s2) falsch.push(`${c.kind} bei ${Math.round(t.s)} m: „${ist}“ statt „${s2}“`);
    }
    kk.stop();
    ok(n >= 10 && !falsch.length, `Weg kurz vor dem Ziel Hanau (${n} Stellen): ${falsch.slice(0, 4).join('; ')}`);
  }
  ok(weg.ueber >= 20 && weg.flug >= 10 && weg.zahlen >= 60, `Weg: Prüfstand ohne Überfahrten, ohne Flüge oder ohne Orte (${JSON.stringify(weg)})`);
}

// Ein anderer Tab ändert den Startort, während die Karte über dem Titel offen ist (main.js nachAnderemTab → menus.js
// refresh('karte') → MapScreen.stand): Die Karte übernimmt Startort, Navi und Besuche an Ort und Stelle – Zoom und
// Ausschnitt bleiben, die offene Ortskarte nennt den neuen Startort. (Code-Audit 11 R38-D2, 20.12.2026: Bis zum Schließen
// stand beim alten Ort „Hier startet der nächste Stream“, der Weg „ab <alter Ort>“.)
{
  const save = structuredClone(DEFAULT_SAVE);
  save.visits = { Fulda: 2, Erlensee: 1 };
  const erlensee = places.findIndex((p) => p.key === 'Erlensee');
  const pick = () => null;
  const k = new MapScreen();
  k.mount(lauscht(node('section')), { save, home: 'Fulda', pick });
  k.w = 800;
  k.h = 600;
  k.ps = 1;
  k.x = 123;
  k.y = 456;
  k.scale = 77;
  const zeilen = () => all(k.card).filter((n) => /^mc-row\b/.test(n.className)).map((n) => n.kids[1].textContent);
  k.select(fulda);
  ok(zeilen().includes('Hier startet der nächste Stream'), `Karte: Fulda als Startort ohne „Hier startet …“ (${zeilen().join(' | ')})`);
  // der andere Tab schreibt: Startort Erlensee, Hanau besucht (Spielstand an Ort und Stelle neu gelesen, tabs.js reload)
  save.visits.Hanau = 1;
  const ok2 = typeof k.stand === 'function';
  ok(ok2, 'Karte: MapScreen.stand fehlt – ein neuer Stand des Spielstands käme nur mit einem neuen Einhängen (Zoom zurück)');
  if (ok2) k.stand({ save, home: 'Erlensee', pick });
  ok(k.x === 123 && k.y === 456 && k.scale === 77, `Karte: neuer Stand setzt den Ausschnitt zurück (${k.x}, ${k.y}, ${k.scale})`);
  ok(k.sel === fulda && !zeilen().includes('Hier startet der nächste Stream'), `Karte: Ortskarte von Fulda nennt nach dem Wechsel noch „Hier startet …“ (${zeilen().join(' | ')})`);
  ok(all(k.card).some((n) => n.tag === 'button' && n.className.includes('mc-pick')), 'Karte: Fulda ist nach dem Wechsel kein wählbarer Startort');
  ok(zeilen().some((z) => z.endsWith('ab ' + startNameVon('Erlensee'))), `Karte: Weg nach Fulda nicht ab Erlensee (${zeilen().join(' | ')})`);
  k.select(erlensee);
  ok(zeilen().includes('Hier startet der nächste Stream'), `Karte: Erlensee nach dem Wechsel ohne „Hier startet …“ (${zeilen().join(' | ')})`);
  const hanau = places.findIndex((p) => p.key === 'Hanau');
  ok(k.visited.includes(hanau), 'Karte: der neue Besuch (Hanau) fehlt nach dem neuen Stand');
  // die Zahlen oben mit dem neuen Stand: drei besuchte Orte, die Kilometer aus dem anderen Tab (Code-Audit 11 R39-D1,
  // 20.12.2026: Die Herzen kamen neu, oben stand bis zum Schließen „2 von … Orten“ und „0 km gefahren“)
  const chipText = () => all(k.root).filter((n) => n.className === 'map-chip').map((n) => n.kids[1].textContent);
  ok(chipText()[0] === visitLine(save.visits) && chipText()[0].startsWith('3 '), `Karte: besuchte Orte oben nach dem neuen Stand „${chipText()[0]}“ statt „${visitLine(save.visits)}“`);
  save.stats.reiseKm = 1234;
  k.stand({ save, home: 'Erlensee', pick });
  ok(chipText()[2] === fmtOdo(1234) + ' gefahren', `Karte: Kilometer oben nach dem neuen Stand „${chipText()[2]}“ statt „${fmtOdo(1234)} gefahren“`);
  // der Ausschnitt bleibt auch mit offener Ortskarte, deren Ort aus dem Bild geschoben ist: kein Flug zu ihm (Code-Audit
  // 11 R39-D2, 20.12.2026: stand rief select, und das ließ die Karte nach dem nächsten Bild zum Ort fliegen – mit jedem
  // Schreiben des anderen Tabs, etwa bei jeder Ankunft seines Streams)
  {
    const rafAlt = globalThis.requestAnimationFrame;
    const bilder = [];
    globalThis.requestAnimationFrame = (f) => (bilder.push(f), 1);
    k.root.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 600 });
    k.card.getBoundingClientRect = () => ({ left: 14, top: 300, width: 320, height: 286 });
    k.fly = null;
    k.stand({ save, home: 'Erlensee', pick });
    for (const f of bilder.splice(0)) f(0);
    globalThis.requestAnimationFrame = rafAlt;
    ok(!k.fly && k.x === 123 && k.y === 456 && k.scale === 77 && k.sel === erlensee, `Karte: neuer Stand mit offener Ortskarte fliegt zum Ort (${JSON.stringify(k.fly && { x: k.fly.x, y: k.fly.y, s: k.fly.s })})`);
  }
  ok(chipText().length === all(k.root).filter((n) => n.className === 'map-chips')[0].kids.length && all(k.root).filter((n) => n.className === 'map-chips').length === 1, 'Karte: Zahlen oben nach dem neuen Stand doppelt');
  k.stop();
  // der Fokus auf einem Knopf der Ortskarte bleibt dort (Code-Audit 11 R39-D3, 20.12.2026: stand schreibt die
  // Ortskarte neu, und der Fokus auf „Nächsten Stream hier starten“ oder × stand danach nirgends – Enter tat nichts)
  {
    const mk = document.createElement;
    document.createElement = (tag) => {
      const n = mk(tag);
      const ap = n.appendChild;
      n.appendChild = (c) => ((c.parentNode = n), ap(c));
      n.focus = () => (document.activeElement = n);
      n.querySelector = (sel) => all(n).find((x) => x !== n && x.classList.contains(sel.slice(1))) || null;
      return n;
    };
    const f = new MapScreen();
    f.mount(lauscht(node('section')), { save, home: 'Erlensee', pick });
    Object.assign(f, { w: 800, h: 600, ps: 1 });
    f.select(fulda);
    const knopf = (cls) => all(f.card).find((n) => n.className.split(' ').includes(cls));
    knopf('mc-pick').focus();
    f.stand({ save, home: 'Erlensee', pick });
    ok(document.activeElement === knopf('mc-pick'), 'Karte: nach dem neuen Stand steht der Fokus nicht mehr auf „Nächsten Stream hier starten“');
    knopf('map-card-x').focus();
    f.stand({ save, home: 'Erlensee', pick });
    ok(document.activeElement === knopf('map-card-x'), 'Karte: nach dem neuen Stand steht der Fokus nicht mehr auf ×');
    // Fulda wird im anderen Tab Startort: Den Startknopf gibt es nicht mehr, der Fokus geht auf ×
    knopf('mc-pick').focus();
    f.stand({ save, home: 'Fulda', pick });
    ok(!knopf('mc-pick') && document.activeElement === knopf('map-card-x'), 'Karte: Startknopf weg, der Fokus steht nicht auf ×');
    f.stop();
    document.activeElement = null;
    document.createElement = mk;
  }
  // menus.js: refresh('karte') hängt nicht neu ein, sondern gibt der offenen Karte den neuen Stand
  const { Menus } = await import('../src/ui/menus.js');
  const D = { save, home: 'Erlensee', pick };
  const got = [];
  let eingehaengt = 0;
  Menus.prototype.refresh.call({ current: 'karte', screens: { karte: node('section') }, data: null, h: { dataFor: () => D }, mapScreen: { stand: (d) => got.push(d) }, render_karte: () => eingehaengt++, watchScroll: () => {} }, 'karte');
  ok(got.length === 1 && got[0] === D && eingehaengt === 0, `menus.refresh('karte'): ${got.length}× stand, ${eingehaengt}× neu eingehängt (Zoom zurück)`);
}

// Einwohner auf der Ortskarte (Code-Audit 11 R84-A176, 1.1.2027): Sieben Orte trugen die Zahl eines Namensvetters, „Alfeld
// (Mittelfranken) · 19.138 Einwohner“ ist Alfeld an der Leine. 22 waren grob geschätzt (Torfhaus 100: Adam, 7.12.2017, „so
// klein, dass Wikipedia keine Einwohnerzahl kennt“), 32 überholt. Jetzt steht dort die Zahl aus src/map/einwohner.js; pop
// bleibt das Maß des gebauten Orts. Geprüft an allen Ortskarten, dazu jede Chatzeile, die für ihren Ort eine Zahl nennt.
const einwohner = { mit: 0, chat: 0 };
{
  const { EINWOHNER } = await import('../src/map/einwohner.js');
  const { ORT_CHAT } = await import('../src/data-orte-chat.js');
  const { isModellstadt } = await import('../src/world/kit/ortsprofil.js');
  const { fmtNum } = await import('../src/util.js');
  for (const key in EINWOHNER) ok(places.some((p) => p.key === key), `Einwohner: „${key}“ ist kein Ort der Karte`);
  const k = new MapScreen();
  k.mount(lauscht(node('section')), { save: structuredClone(DEFAULT_SAVE) });
  const karte = {};
  places.forEach((p, i) => {
    k.select(i);
    karte[p.key] = all(k.card).find((n) => n.className === 'mc-sub').textContent;
  });
  k.stop();
  // die sieben Verwechslungen, eine Schätzung, eine überholte Zahl
  for (const [key, zahl] of Object.entries({
    Alfeld: '1.125', 'Borken (Hessen)': '12.268', 'Fredericksburg (Texas)': '10.875', Friedrichstadt: '2.563', Kirchheim: '3.623',
    'Rüdersdorf bei Berlin': '15.889', Walldorf: '18.767', Haverslev: '772', Luxemburg: '137.696',
  })) ok(karte[key].endsWith(` · ${zahl} Einwohner`), `Einwohner: Auf der Ortskarte von ${key} steht „${karte[key]}“, richtig sind ${zahl}`);
  ok(karte.Torfhaus === 'Deutschland', `Einwohner: Torfhaus hat keine eigene Zahl, auf der Karte steht „${karte.Torfhaus}“`);
  for (const p of places) {
    const text = karte[p.key];
    if (isModellstadt(p)) continue;
    const n = EINWOHNER[p.key] ?? p.pop;
    const m = /^[^·]+(?: · (rund )?([\d.]+) Einwohner)?$/.exec(text);
    ok(m && (m[2] || '') === (n > 0 ? fmtNum(n) : ''), `Einwohner: ${p.key} hat ${n}, auf der Karte steht „${text}“`);
    if (m && m[2]) einwohner.mit++;
    // drei Nullen am Ende sind geschätzt oder gerundet
    if (m && m[2] && n % 1000 === 0) ok(m[1], `Einwohner: ${p.key} nennt die runde Zahl ohne „rund“ („${text}“)`);
    for (const zeile of ORT_CHAT[p.key] || []) {
      const z = /(?:hat|:) ([\d.]+) Einwohner/.exec(zeile);
      if (!z) continue;
      einwohner.chat++;
      ok(m && z[1] === m[2], `Einwohner: Der Chat nennt für ${p.key} ${z[1]}, die Karte „${text}“`);
    }
  }
  ok(einwohner.mit > 400 && einwohner.chat >= 4, `Einwohner: nur ${einwohner.mit} Karten und ${einwohner.chat} Chatzeilen mit Zahl`);
}

if (fails) {
  console.error(`karte-test: ${fails} von ${checks} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
console.log(`karte-test: ok (${checks} Prüfungen: einhängen ${JSON.stringify(eins)}, zweimal eingehängt gleich, ausgehängt nichts übrig, Antippen aus Titel und Pause; neuer Startort an Ort und Stelle; Weg wie im Navi an ${weg.orte} Ortskarten, ${weg.ueber} mit Überfahrt, ${weg.flug} davon mit Flug; Einwohner an ${einwohner.mit} Ortskarten und in ${einwohner.chat} Chatzeilen)`);
