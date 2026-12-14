// Eigener Zufall je Bereich (src/zufall.js, Code-Audit 6, Befund 5): Bild, Klang und Verkehr ziehen nicht mehr aus
// dem einen Math.random, aus dem auch Gebote, Chat, Gags und Prüfstände ziehen.
// - zufall(bereich): je Bereich eine feste Folge; gleicher Keim → gleiche Folge, anderer Keim → andere, anderer
//   Bereich → andere; zufallKeim setzt alle Bereiche zurück.
// - mitZufall(q, f): f würfelt mit q; danach (auch nach einem Fehler) ist Math.random wieder das alte.
// - Der echte Verkehr (world/traffic.js) – Füllen, eine Minute Fahrt, Kolonne, Drängler, Schwertransport, Polizei –
//   zieht keine einzige Zahl aus Math.random, wohl aber aus seinem Bereich. Gegenprobe: Leitet man den Bereich
//   „verkehr“ auf Math.random um (so wie es vor Befund 5 war), schlägt dieselbe Prüfung an. Der Bau der Fahrzeuge
//   würfelt für sich (fahrzeugbau): Gleicher Keim gibt gleichen Verkehr, ob die Wagen neu gebaut werden oder nicht.
// - Bild und Klang (Regen, Spritzwasser, Klänge, Konfetti, Pappkartons, Blinzeln von NOMI) enthalten kein
//   Math.random mehr; die beiden Würfe beim Laden der Seite (Kennung des Tabs, Schmutz der Scheibe) bleiben
//   bewusst beim echten Zufall: zwei Tabs sollen verschiedene Kennungen haben.
//   node tools/zufall-test.mjs
import { readFileSync } from 'node:fs';
import { zufall, zufallKeim, mitZufall } from '../src/zufall.js';
import { mulberry32 } from '../src/util.js';

// Leinwand als Attrappe (Kennzeichen und Planen der Fahrzeuge malen im Spiel auf eine Zeichenfläche)
const leinwand = new Proxy({}, {
  get: (t, k) => (k === 'measureText' ? (x) => ({ width: String(x).length * 10 }) : k === 'getImageData' || k === 'createImageData' ? (...a) => ({ data: new Uint8ClampedArray(a[a.length - 2] * a[a.length - 1] * 4) }) : k.startsWith?.('create') ? () => ({ addColorStop() {} }) : k in t ? t[k] : () => {}),
  set: (t, k, v) => ((t[k] = v), true),
});
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => leinwand, style: {} }) };
const { Traffic } = await import('../src/world/traffic.js');

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (!cond) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
}
const folge = (q, n = 8) => Array.from({ length: n }, () => q.random());

// --- die Quellen ----------------------------------------------------------------------------------------------
zufallKeim(7);
const a1 = folge(zufall('optik'));
const v1 = folge(zufall('verkehr'));
zufallKeim(7);
ok(JSON.stringify(folge(zufall('optik'))) === JSON.stringify(a1), 'gleicher Keim, andere Folge (optik)');
ok(JSON.stringify(folge(zufall('verkehr'))) === JSON.stringify(v1), 'gleicher Keim, andere Folge (verkehr)');
ok(JSON.stringify(a1) !== JSON.stringify(v1), 'zwei Bereiche würfeln dieselbe Folge');
zufallKeim(8);
ok(JSON.stringify(folge(zufall('optik'))) !== JSON.stringify(a1), 'anderer Keim, dieselbe Folge');
ok(zufall('optik') === zufall('optik'), 'zufall(bereich) gibt nicht immer dieselbe Quelle');
const q = zufall('pruef');
const zahlen = folge(q, 2000);
ok(zahlen.every((x) => x >= 0 && x < 1), 'Zahl außerhalb von [0, 1)');
const mittel = zahlen.reduce((s, x) => s + x, 0) / zahlen.length;
ok(Math.abs(mittel - 0.5) < 0.03, `Mittel ${mittel.toFixed(3)}: Folge nicht gleich verteilt`);
for (let i = 0; i < 200; i++) {
  const r = q.randInt(2, 5);
  ok(Number.isInteger(r) && r >= 2 && r <= 5, `randInt(2, 5) = ${r}`);
  if (!(r >= 2 && r <= 5)) break;
}

// --- mitZufall -------------------------------------------------------------------------------------------------
// (gezählt statt verglichen: Die Rüttel-Probe hüllt jeden Würfel ein, der Math.random zugewiesen wird)
{
  let gz = 0;
  const g = mulberry32(42);
  Math.random = () => (gz++, g());
  const m = zufall('pruef-mit');
  const eigen = m.random;
  let mz = 0;
  m.random = () => (mz++, eigen());
  Math.random();
  const g0 = gz;
  mitZufall(m, () => {
    for (let i = 0; i < 5; i++) Math.random();
  });
  ok(mz >= 5 && gz === g0, `mitZufall: drinnen zog Math.random ${mz}× aus der Quelle und ${gz - g0}× aus dem alten Würfel`);
  const m0 = mz;
  Math.random();
  ok(gz > g0 && mz === m0, 'mitZufall: danach würfelt Math.random nicht wieder mit dem alten Würfel');
  try {
    mitZufall(m, () => {
      throw new Error('x');
    });
  } catch {
    /* erwartet */
  }
  const g1 = gz;
  Math.random();
  ok(gz > g1 && mz === m0, 'mitZufall: nach einem Fehler würfelt Math.random nicht wieder mit dem alten Würfel');
  m.random = eigen;
}

// --- der echte Verkehr ------------------------------------------------------------------------------------------
/** Fährt den Verkehr eine Minute (dazu alle Sonderfälle) und zählt, was er aus Math.random und aus „verkehr“ zieht. */
function verkehrFahrt(keim) {
  let global = 0;
  const g = mulberry32(99);
  Math.random = () => (global++, g());
  zufallKeim(keim);
  const V = zufall('verkehr');
  const eigen = V.random;
  let bereich = 0;
  V.random = () => (bereich++, eigen());
  const tr = new Traffic({ add() {} });
  global = 0; // (die Gruppe des Verkehrs selbst entsteht einmal beim Laden der Seite)
  tr.reset();
  const P = { s: 5000, x: 0, speed: 25, v: 25, len: 4.7, w: 1.9 };
  const env = { difficulty: 0.6, leftOpen: false, rain: 0 };
  tr.populate(P.s, P.speed);
  for (let i = 0; i < 1800; i++) {
    P.s += P.speed / 30;
    tr.update(1 / 30, 100 + i / 30, P, env);
  }
  tr.kolonne(P.s);
  tr.draengler(P);
  tr.schwertransport(P.s);
  tr.police(P.s, 'Bitte folgen', P.speed);
  tr.elefantenrennen(P.s);
  tr.megafon(P);
  for (let i = 0; i < 300; i++) {
    P.s += P.speed / 30;
    tr.update(1 / 30, 160 + i / 30, P, env);
  }
  V.random = eigen;
  const bild = tr.cars.map((c) => `${c.lane}:${Math.round(c.s)}:${c.v.kind}`).join(' ');
  return { global, bereich, bild, n: tr.cars.length };
}
const f1 = verkehrFahrt(11);
ok(f1.n > 10, `nur ${f1.n} Autos im Verkehr: die Fahrt prüft nichts`);
ok(f1.global === 0, `der Verkehr zog ${f1.global} Zahlen aus Math.random (Gebote, Chat und Gags verschieben sich mit jedem Auto)`);
ok(f1.bereich > 100, `der Verkehr zog nur ${f1.bereich} Zahlen aus seinem Bereich: würfelt er überhaupt?`);
const f2 = verkehrFahrt(11);
// (die erste Fahrt baut jedes Fahrzeug neu und zieht dabei mehr Zahlen, vehicles.js bisherEinmal; die zweite holt aus
// dem Vorrat und findet alles im Zwischenspeicher – das würfelt in „fahrzeugbau“ und ändert den Verkehr nicht)
ok(f2.bild === f1.bild, 'gleicher Keim, anderer Verkehr (hängt der Verkehr am Bau der Fahrzeuge?)');
const f3 = verkehrFahrt(12);
ok(f3.bild !== f1.bild, 'anderer Keim, derselbe Verkehr');

// Gegenprobe: wie vor Befund 5 – der Bereich „verkehr“ würfelt mit dem einen Math.random
{
  let global = 0;
  const g = mulberry32(99);
  const zaehler = () => (global++, g());
  Math.random = zaehler;
  const V = zufall('verkehr');
  const eigen = V.random;
  V.random = zaehler;
  const tr = new Traffic({ add() {} });
  global = 0;
  tr.reset();
  const P = { s: 5000, x: 0, speed: 25, v: 25, len: 4.7, w: 1.9 };
  tr.populate(P.s, P.speed);
  for (let i = 0; i < 300; i++) {
    P.s += P.speed / 30;
    tr.update(1 / 30, 100 + i / 30, P, { difficulty: 0.6, leftOpen: false, rain: 0 });
  }
  V.random = eigen;
  ok(global > 0, 'Gegenprobe: auch der alte Weg über Math.random wird nicht gezählt – die Prüfung oben sagt nichts');
}

// --- Bild und Klang ---------------------------------------------------------------------------------------------
const ohne = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
for (const f of ['src/fx/rain.js', 'src/audio.js', 'src/cockpit/cockpit.js', 'src/ui/ui.js', 'src/cockpit/nomi.js', 'src/world/traffic.js']) {
  const src = ohne(readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
  const n = (src.match(/Math\.random\b/g) || []).length;
  ok(n === 0, `${f}: ${n}× Math.random – Bild, Klang und Verkehr würfeln mit zufall('optik') bzw. zufall('verkehr')`);
}

console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);
console.log('Eigener Zufall je Bereich: in Ordnung');
