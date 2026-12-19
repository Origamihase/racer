// Der Blick der Hauptkamera bei Wechseln des Zustands (Code-Audit 11, Runde 11, Prüfer „kamera“): Pause, Fenstergröße,
// neuer Stream. Statisch über main.js und dynamisch über src/main/kameras.js (ohne Grafik).
//
// 1. Pause (R11-K1): Das Cockpit steht in der Pause so, wie die Fahrt es stellt – über dieselbe Funktion
//    (cockpitBlick), sonst fehlt dem Bild der Pause, was die Fahrt dazutut (Blick in die Kurve, Neigung, Kopfruck), und
//    der Blick springt beim Öffnen der Pause und beim Weiterfahren.
// 2. Fenstergröße (R11-K2): Ein neues Format passt den zuletzt verlangten Bildwinkel neu ein (kameras.js fitFov), wie
//    setFov ihn für dieses Format gäbe – auch in der Pause, in der niemand setFov ruft. Das Seitenverhältnis der
//    Hauptkamera setzt nur kameras.js.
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
  const ende = main.indexOf("if (input.take('pause'))", pz);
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

console.log(`blick: ${checks - fails}/${checks} Prüfungen ok`);
if (fails) process.exit(1);
