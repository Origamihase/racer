// Der Blick der Hauptkamera bei Wechseln des Zustands (Code-Audit 11, Runde 11, Prüfer „kamera“): Pause, Fenstergröße,
// neuer Stream. Statisch über main.js und dynamisch über src/main/kameras.js (ohne Grafik).
//
// 1. Pause (R11-K1): Das Cockpit steht in der Pause so, wie die Fahrt es stellt – über dieselbe Funktion
//    (cockpitBlick), sonst fehlt dem Bild der Pause, was die Fahrt dazutut (Blick in die Kurve, Neigung, Kopfruck), und
//    der Blick springt beim Öffnen der Pause und beim Weiterfahren.
// 2. Fenstergröße (R11-K2): Ein neues Format passt den zuletzt verlangten Bildwinkel neu ein (kameras.js fitFov), wie
//    setFov ihn für dieses Format gäbe – auch in der Pause, in der niemand setFov ruft. Das Seitenverhältnis der
//    Hauptkamera setzt nur kameras.js.
// 3. Neuer Stream (R11-K3): Was kameras.js zwischen den Bildern hält (Tempo-Gefühl, Blick in die Kurve, Drohne), steht
//    nach startRun wie nach dem Laden der Seite (resetKameras, dazu jolt.reset); jede neue Variable auf oberster Ebene
//    von kameras.js gehört dorthin oder mit Grund in BLEIBT_KAMERA. Das Tempo-Gefühl folgt dem Tempo auch in der Drohne.
//    Jeder Bildeffekt in main.js fxState (Funkloch-Störung, Frosch, Blitz, Kofferraum-Kamera) beginnt mit 0, die
//    Abblende mit 1 (R52-K1).
//
//   node tools/blick-test.mjs
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { PerspectiveCamera } from 'three';
import { setSceneContext } from '../src/scenes/context.js';
import * as kameras from '../src/main/kameras.js';

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (!cond) {
    fails++;
    console.error('✗ ' + msg);
  }
}
const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const ohneKommentare = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');
const main = ohneKommentare(src('main.js'));

// --- 1. Pause: derselbe Blick wie in der Fahrt ----------------------------------------------------------------------
{
  const def = main.match(/\nfunction cockpitBlick\(p, speed, dt\) \{([\s\S]*?)\n\}/);
  ok(!!def, 'main.js: keine Funktion cockpitBlick(p, speed, dt) für den Blick im Cockpit');
  const body = def ? def[1] : '';
  ok(/cockpit\.placeCamera\(camera, carMatrix, simT, speed, chassis, dt, /.test(body) && /lookAhead\.yaw/.test(body) && /lookAhead\.pitch/.test(body) && /jolt\.apply\(camera, carMatrix\)/.test(body), 'main.js: cockpitBlick stellt nicht Kopf, Blick in die Kurve und Kopfruck');
  // alles, was die Hauptkamera im Cockpit über den Kopf hinaus dreht oder versetzt, steht nur dort
  const rest = def ? main.replace(def[0], '') : main;
  for (const re of [/\bcamera\.rotateOn(World)?Axis\(/g, /\bjolt\.apply\(/g, /\blookAhead\.(yaw|pitch)\b/g]) {
    const n = (rest.match(re) || []).length;
    ok(n === 0, `main.js: ${re.source} ${n}-mal außerhalb von cockpitBlick – die Pause zeichnete dann einen anderen Blick als die Fahrt`);
  }
  // der Zweig der Pause im Zustand drive: das Cockpit über cockpitBlick, keine eigene Lage des Kopfs
  const a = main.indexOf("case 'drive': {");
  const pz = main.indexOf('if (paused) {', a);
  const ende = main.indexOf("input.take('pause')", pz);
  const pause = a >= 0 && pz > a && ende > pz ? main.slice(pz, ende) : '';
  ok(pause.length > 0, "main.js: Zweig der Pause in case 'drive' nicht gefunden");
  ok(/if \(view === 'cockpit'\) cockpitBlick\(p, 0, 0\);/.test(pause), 'main.js: Die Pause stellt das Cockpit nicht über cockpitBlick(p, 0, 0)');
  ok(!/placeCamera\(/.test(pause), 'main.js: Die Pause stellt den Kopf im Cockpit selbst (placeCamera) statt über cockpitBlick');
  // die Fahrt im Cockpit ebenso
  const fahrt = main.slice(ende, main.indexOf('if (game.over) {', ende));
  ok(/if \(view === 'cockpit'\) \{\s*cockpitBlick\(p, p\.speed, dt\);/.test(fahrt), 'main.js: Die Fahrt stellt das Cockpit nicht über cockpitBlick(p, p.speed, dt)');
}

// --- 2. Fenstergröße: der Bildwinkel passt sich an -------------------------------------------------------------------
{
  const camera = new PerspectiveCamera(58, 16 / 9, 0.25, 3200);
  setSceneContext({ camera });
  const fenster = (w, h) => (globalThis.window = { innerWidth: w, innerHeight: h });
  const soll = (v, w, h) => {
    const c = new PerspectiveCamera(58, 1, 0.25, 3200);
    setSceneContext({ camera: c });
    fenster(w, h);
    kameras.setFov(v);
    setSceneContext({ camera });
    return c;
  };
  ok(typeof kameras.fitFov === 'function', 'kameras.js: keine Funktion fitFov (neues Fensterformat)');
  const FORMATE = [[1280, 720], [390, 780], [780, 390], [600, 600], [360, 740], [2560, 1080]];
  for (const v of [44, 50, 58, 64.5]) {
    for (const [w0, h0] of FORMATE) {
      for (const [w1, h1] of FORMATE) {
        if (w0 === w1 && h0 === h1) continue;
        fenster(w0, h0);
        kameras.setFov(v);
        fenster(w1, h1);
        if (kameras.fitFov) kameras.fitFov();
        const s = soll(v, w1, h1);
        fenster(w1, h1);
        const gleich = Math.abs(camera.fov - s.fov) < 1e-9 && Math.abs(camera.aspect - s.aspect) < 1e-9 && camera.projectionMatrix.elements.every((e, i) => Math.abs(e - s.projectionMatrix.elements[i]) < 1e-9);
        ok(gleich, `Bildwinkel ${v}° von ${w0} × ${h0} auf ${w1} × ${h1}: fov ${camera.fov.toFixed(2)}, aspect ${camera.aspect.toFixed(3)} statt ${s.fov.toFixed(2)}, ${s.aspect.toFixed(3)}`);
      }
    }
  }
  // ein Bild zwischendurch (merkeKamera, beim Laden aus dem Cockpit): Danach steht die Kamera wie vorher, und ein neues
  // Format passt wieder den Bildwinkel von davor ein. Beim Laden hat noch niemand einen verlangt (frisch)
  const stand = () => JSON.stringify([camera.position, camera.quaternion.toArray(), camera.matrix.elements, camera.matrixWorld.elements, camera.matrixWorldInverse.elements, camera.fov, camera.aspect, camera.projectionMatrix.elements]);
  for (const [v, quer] of [[50], [44], [30, 24]]) {
    fenster(1280, 720);
    kameras.setFov(v, quer);
    camera.position.set(1, 2, 3);
    camera.quaternion.set(0.5, 0.5, 0.5, 0.5);
    camera.matrixWorld.makeTranslation(7, 8, 9); // (steht noch auf dem letzten Bild)
    const vorher = stand();
    const zurueck = kameras.merkeKamera();
    fenster(390, 780);
    kameras.setFov(58);
    camera.position.set(0, 1.2, 0);
    camera.quaternion.identity();
    camera.updateMatrixWorld();
    ok(stand() !== vorher, 'Prüfstand: Das Zwischenbild verstellt die Kamera nicht (Vorbereitung)');
    zurueck();
    ok(stand() === vorher, `merkeKamera: Nach dem Zwischenbild ${stand()} statt ${vorher}`);
    kameras.fitFov();
    const passt = camera.fov;
    kameras.setFov(v, quer);
    ok(Math.abs(passt - camera.fov) < 1e-9, `merkeKamera: Nach dem Zwischenbild passt fitFov ${passt.toFixed(2)}° statt ${camera.fov.toFixed(2)}° ein`);
  }
  // die nahe Ebene (kameras.js NAH) gehört zur Ansicht: Ein Zwischenbild und ein gedrehtes Fenster behalten sie
  {
    const nah = (soll, wann) => ok(camera.near === soll, `Nahe Ebene ${wann}: ${camera.near} statt ${soll} m`);
    const { fahrt, szene } = kameras.NAH;
    fenster(1280, 720);
    kameras.setFov(58, undefined, fahrt);
    const zurueck = kameras.merkeKamera();
    kameras.setFov(44);
    nah(szene, 'in der Szene');
    zurueck();
    nah(fahrt, 'der Fahrt nach dem Zwischenbild');
    fenster(390, 780);
    kameras.fitFov();
    nah(fahrt, 'der Fahrt nach dem Drehen');
    kameras.setFov(44);
    fenster(780, 390);
    kameras.fitFov();
    nah(szene, 'der Szene nach dem Drehen');
  }
  // onResize nimmt fitFov; das Seitenverhältnis der Hauptkamera setzt sonst niemand
  const resize = main.match(/\nfunction onResize\(\) \{([\s\S]*?)\n\}/);
  ok(!!resize && /\n {2}fitFov\(\);/.test(resize[1]), 'main.js: onResize passt den Bildwinkel nicht über fitFov an');
  const dateien = [];
  const lauf = (d) => {
    for (const f of readdirSync(new URL(`../src/${d}`, import.meta.url))) {
      const p = d + f;
      if (statSync(new URL(`../src/${p}`, import.meta.url)).isDirectory()) lauf(p + '/');
      else if (f.endsWith('.js') && p !== 'main/kameras.js') dateien.push(p);
    }
  };
  lauf('');
  ok(dateien.length > 50, `nur ${dateien.length} Dateien unter src/ gelesen`);
  for (const f of dateien) {
    const z = ohneKommentare(src(f)).split('\n').filter((l) => /(^|[^.\w])(m\.)?camera\.(aspect|fov)\s*=(?!=)/.test(l));
    ok(z.length === 0, `${f}: setzt Seitenverhältnis oder Bildwinkel der Hauptkamera an kameras.js vorbei: ${z.map((l) => l.trim()).join(' | ')}`);
  }
}

// --- 3. Neuer Stream: Kamera-Zustand wie nach dem Laden -------------------------------------------------------------
{
  const camera = new PerspectiveCamera(58, 16 / 9, 0.25, 3200);
  setSceneContext({ camera, tempoFeel: true });
  ok(typeof kameras.resetKameras === 'function', 'kameras.js: keine Funktion resetKameras (neuer Stream)');
  const frisch = { fov: kameras.speedFov(0, 0), yaw: kameras.lookAhead.yaw, pitch: kameras.lookAhead.pitch, init: kameras.drone.init };
  for (let i = 0; i < 300; i++) kameras.speedFov(230, 1 / 30);
  kameras.lookAhead.yaw = 0.21;
  kameras.lookAhead.pitch = -0.04;
  kameras.drone.init = true;
  ok(kameras.speedFov(230, 0) > 5, 'Prüfstand: Das Tempo-Gefühl weitet den Blick bei 230 km/h nicht (Vorbereitung)');
  if (kameras.resetKameras) kameras.resetKameras();
  const nach = { fov: kameras.speedFov(0, 0), yaw: kameras.lookAhead.yaw, pitch: kameras.lookAhead.pitch, init: kameras.drone.init };
  ok(JSON.stringify(nach) === JSON.stringify(frisch), `Nach resetKameras ${JSON.stringify(nach)} statt wie nach dem Laden ${JSON.stringify(frisch)}`);
  // jede Variable auf oberster Ebene von kameras.js (let) und jeder Zustand in einem Objekt (lookAhead, drone) wird in
  // resetKameras gesetzt – oder hat einen Grund, zu bleiben
  const BLEIBT_KAMERA = {
    orbitCam: 'einmal gebaut (createOrbit), sein Zustand orbit beginnt mit drone.init = false neu',
    orbit: 'wie orbitCam',
    fovWant: 'gehört zum Fenster (fitFov), nicht zum Stream; setFov setzt ihn in jedem Bild neu',
    querWant: 'wie fovWant',
    nahWant: 'wie fovWant (fitFov hält die nahe Ebene derselben Ansicht)',
  };
  const ks = ohneKommentare(src('main/kameras.js'));
  const reset = (ks.match(/\nexport function resetKameras\(\) \{([\s\S]*?)\n\}/) || ['', ''])[1];
  const lets = [...ks.matchAll(/^let (\w+)/gm)].map((x) => x[1]);
  ok(lets.length >= 3, `nur ${lets.length} Variablen auf oberster Ebene von kameras.js gefunden`);
  const bleibt = lets.filter((v) => !new RegExp(`\\n {2}${v} = `).test(reset));
  for (const v of bleibt) ok(Object.hasOwn(BLEIBT_KAMERA, v), `kameras.js: ${v} bleibt vom alten Stream (nicht in resetKameras, kein Grund in BLEIBT_KAMERA)`);
  for (const v of Object.keys(BLEIBT_KAMERA)) ok(bleibt.includes(v), `BLEIBT_KAMERA: ${v} fehlt oder wird inzwischen zurückgesetzt`);
  for (const k of ['lookAhead.yaw', 'lookAhead.pitch', 'drone.init']) ok(reset.includes(`\n  ${k} = `), `kameras.js: resetKameras setzt ${k} nicht`);
  const start = main.match(/\nfunction startRun\(\) \{([\s\S]*?)\n\}/);
  ok(!!start && /\n {2}resetKameras\(\);/.test(start[1]) && /\n {2}jolt\.reset\(\);/.test(start[1]) && /\n {2}chassis\.reset\(\);/.test(start[1]), 'main.js: startRun setzt Kameras, Kopfruck oder Fahrwerk nicht zurück');
  // (R52-K1) die Bildeffekte (main.js fxState: Funkloch-Störung, Frosch, Blitz, Kofferraum-Kamera …) stehen in der Pause
  // still – jeder davon beginnt den neuen Stream wie nach dem Laden (0), nur die Abblende (fade) mit 1: Die Startszene
  // blendet auf
  const fxDef = main.match(/\nconst fxState = \{([^}]*)\};/);
  ok(!!fxDef, 'main.js: keine Zeile const fxState = { … }');
  const fxKeys = fxDef ? [...fxDef[1].matchAll(/(\w+):/g)].map((x) => x[1]) : [];
  ok(fxKeys.length >= 6 && fxKeys.includes('glitch') && fxKeys.includes('trunk'), `main.js fxState: nur ${fxKeys.join(', ')} gelesen`);
  const body = start ? start[1] : '';
  const zuweisung = body.match(/Object\.assign\(fxState, \{([^}]*)\}\)/);
  const neu = {};
  if (zuweisung) for (const x of zuweisung[1].matchAll(/(\w+): ([\w.]+)/g)) neu[x[1]] = x[2];
  for (const x of body.matchAll(/\n {2}fxState\.(\w+) = ([\w.]+);/g)) neu[x[1]] = x[2];
  for (const k of fxKeys) {
    const soll = k === 'fade' ? '1' : '0';
    ok(neu[k] === soll, `main.js startRun: fxState.${k} ${k in neu ? `= ${neu[k]}` : 'bleibt vom alten Stream'} statt ${soll} – nach „Neustart“ aus der Pause liefe der Effekt im neuen Stream weiter`);
  }
  // das Tempo-Gefühl läuft in jedem Bild der Fahrt, auch in der Drohne
  const drohne = main.match(/\} else \{\s*(?:\/\/[^\n]*\s*)*speedFov\(p\.kmh, dt\);\s*placeDrone\(dt, 'follow'\);\s*\}\s*if \(game\.over\)/);
  ok(!!drohne, "main.js: In der Drohne läuft das Tempo-Gefühl nicht mit (else { speedFov(p.kmh, dt); placeDrone(dt, 'follow'); } vor if (game.over))");
}

console.log(`blick: ${checks - fails}/${checks} Prüfungen ok`);
if (fails) process.exit(1);
