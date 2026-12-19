// Der Blick der Hauptkamera bei Wechseln des Zustands (Code-Audit 11, Runde 11, Prüfer „kamera“): Pause, Fenstergröße,
// neuer Stream. Statisch über main.js und dynamisch über src/main/kameras.js (ohne Grafik).
//
// 1. Pause (R11-K1): Das Cockpit steht in der Pause so, wie die Fahrt es stellt – über dieselbe Funktion
//    (cockpitBlick), sonst fehlt dem Bild der Pause, was die Fahrt dazutut (Blick in die Kurve, Neigung, Kopfruck), und
//    der Blick springt beim Öffnen der Pause und beim Weiterfahren.
//
//   node tools/blick-test.mjs
import { readFileSync } from 'node:fs';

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

console.log(`blick: ${checks - fails}/${checks} Prüfungen ok`);
if (fails) process.exit(1);
