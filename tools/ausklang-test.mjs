// Prüfstand „Ausklang nach dem Stream“ (Antwort des Eigentümers vom 19.12.2026 auf Code-Audit 11, Runde 15, Frage 1:
// „Ja, Tempo läuft weiter“ – „In den 2,6 s Ausrollen vor dem Abspann zeigt der Tacho das echte Tempo, bis der Wagen
// steht.“). Nach dem Ende eines Streams rollt der Wagen in main.js 2,6 s aus ('ending'), das HUD bleibt sichtbar, bekommt
// aber kein Spiel mehr. Der Tacho stand dort beim Tempo des letzten Fahrbilds (Probe: „124 km/h“ bei player.kmh 57,
// dann 6). Geprüft:
//   1. hudTacho (ui.js) für jeden Zustand: in der Fahrt die Zahl des Mittelbildschirms, solange er zeichnet, sonst null;
//      im Ausklang das Tempo des Wagens; im Titel und im Abspann null.
//   2. Das echte HUD (ui.js, kleiner DOM) mit genau den Argumenten, die main.js an ui.update gibt (aus dem Quelltext des
//      Aufrufs), in einem simulierten Stream: Fahrt mit Tempo, Ende, 2,6 s Ausrollen mit der Bremse des Abspanns
//      (abspannFahrt) – in jedem Bild zeigt der Tacho tachoKmh(player.kmh), am Ende das Tempo, mit dem der Wagen steht
//      oder rollt. Uhr, Zuschauer, Kasse und Kilometer bleiben beim Stand am Ende des Streams.
//   node tools/ausklang-test.mjs
import { mainSource } from './lib/main-source.mjs';
import { installHud } from './lib/fakedom.mjs';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { abspannFahrt } from '../src/game/game.js';
import { tachoKmh } from '../src/util.js';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  console.error('FEHLER: ' + msg);
};

installHud();
const uiMod = await import('../src/ui/ui.js');
const { UI } = uiMod;
const hudTacho = uiMod.hudTacho;

// --- 1. hudTacho je Zustand --------------------------------------------------------------------------------------
ok(typeof hudTacho === 'function', 'ui.js: hudTacho fehlt (die Zahl des Tachos für ui.update)');
if (typeof hudTacho === 'function') {
  const zeichnet = { live: true, hudOut: false, kmh: 88 };
  const drohne = { live: false, hudOut: true, kmh: 77 };
  const aus = { live: false, hudOut: false, kmh: 124 };
  for (const state of ['drive', 'charge']) {
    ok(hudTacho(state, zeichnet, 50) === 88 && hudTacho(state, drohne, 50) === 77, `hudTacho ${state}: nicht die Zahl des Mittelbildschirms`);
    ok(hudTacho(state, aus, 50) === null, `hudTacho ${state}: ohne Mittelbildschirm nicht null (das HUD rechnet selbst)`);
  }
  for (const kmh of [124, 57.4, 6.6, 0]) ok(hudTacho('ending', aus, kmh) === tachoKmh(kmh), `hudTacho ending bei ${kmh} km/h: ${hudTacho('ending', aus, kmh)}`);
  for (const state of ['title', 'over']) ok(hudTacho(state, zeichnet, 50) === null && hudTacho(state, aus, 50) === null, `hudTacho ${state}: nicht null`);
}

// --- 2. das echte HUD mit den Argumenten von main.js ---------------------------------------------------------------
// der Aufruf in main.js: ui.update(paused ? 0 : dt, <Spiel>, <Tacho>) – die beiden Ausdrücke, an den Kommas der obersten
// Ebene getrennt, werden mit den Namen aus main.js ausgewertet
const src = mainSource();
const m = src.match(/\n\s*ui\.update\(paused \? 0 : dt, (.*)\);\n/);
ok(!!m, 'main.js: der Aufruf ui.update(paused ? 0 : dt, …) fehlt');
const args = [];
if (m) {
  let tiefe = 0;
  let a = '';
  for (const c of m[1]) {
    if (c === '(') tiefe++;
    if (c === ')') tiefe--;
    if (c === ',' && !tiefe) {
      args.push(a.trim());
      a = '';
    } else a += c;
  }
  args.push(a.trim());
}
ok(args.length === 2, `main.js: ui.update bekommt ${args.length + 1} statt 3 Argumente`);
const namen = ['state', 'game', 'cockpit', 'p', 'hudTacho', 'tachoKmh'];
const ausdruck = (e) => new Function(...namen, `return (${e});`);
if (args.length === 2) {
  const spiel = ausdruck(args[0]);
  const tacho = ausdruck(args[1]);
  for (const seed of [2, 7]) {
    const sim = makeStream({ driver: DRIVERS.zuegig, seed });
    const g = sim.game;
    const p = g.player;
    // die Fahrt bis zu einem guten Tempo (der Mittelbildschirm zeichnet nicht: Drohne ohne Kärtchen, das HUD rechnet)
    let n = 0;
    while (p.kmh < 100 && n++ < 600) sim.step(1);
    ok(p.kmh >= 100, `Seed ${seed}: kein Tempo über 100 km/h (${p.kmh.toFixed(0)})`);
    const hud = new UI(document.createElement('div'));
    const cockpit = { screen: { live: false, hudOut: false, kmh: 0 } };
    const bild = (state, dt) => {
      hud.update(dt, spiel(state, g, cockpit, p, hudTacho, tachoKmh), tacho(state, g, cockpit, p, hudTacho, tachoKmh));
    };
    hud.lastHud = 0;
    bild('drive', 1 / 60);
    const vorher = hud.speedEl.textContent;
    ok(vorher === tachoKmh(p.kmh) + ' km/h', `Seed ${seed}: in der Fahrt zeigt der Tacho ${vorher} bei ${p.kmh.toFixed(1)} km/h`);
    const stand = () => [hud.timeEl.textContent, hud.viewersEl.textContent, hud.moneyRow.textContent, hud.distEl.textContent].join(' | ');
    g.end('quit');
    const amEnde = stand();
    // 2,6 s Ausrollen wie main.js ('ending': abspannFahrt, der Verkehr ohne Wagen)
    const traffic = { update: () => [] };
    const falsch = [];
    let t = 0;
    for (let i = 0; i < 156; i++) {
      t += 1 / 60;
      abspannFahrt(1 / 60, t, p, traffic, 0);
      bild('ending', 1 / 60);
      const soll = tachoKmh(p.kmh) + ' km/h';
      if (hud.speedEl.textContent !== soll && falsch.length < 3) falsch.push(`${t.toFixed(2)} s: ${hud.speedEl.textContent} statt ${soll}`);
    }
    ok(!falsch.length, `Seed ${seed}: Im Ausklang (Ende bei ${vorher}) zeigt der Tacho nicht das Tempo des Wagens: ${falsch.join(', ')}`);
    ok(hud.speedEl.textContent !== vorher, `Seed ${seed}: Der Tacho steht nach 2,6 s Ausrollen noch bei ${vorher} (Wagen ${p.kmh.toFixed(1)} km/h)`);
    ok(stand() === amEnde, `Seed ${seed}: Im Ausklang ändern sich Uhr, Zuschauer, Kasse oder Kilometer: „${amEnde}“ → „${stand()}“`);
    console.log(`  Seed ${seed}: Ende bei ${vorher}, nach 2,6 s Ausrollen ${hud.speedEl.textContent}`);
  }
}

if (fails) {
  console.error(`ausklang-test: ${fails} von ${checks} Prüfungen FEHLGESCHLAGEN`);
  process.exit(1);
}
console.log(`ausklang-test: alles gut (${checks} Prüfungen)`);
