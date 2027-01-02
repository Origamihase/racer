// Kein Aufruf gibt eine Option mit, die niemand liest: node tools/optionen-test.mjs [Teil eines Dateinamens]
//
// Gefunden am 1.1.2027 (Code-Audit 11, Runde 84, A167): quad(…, { zwei: true }) hieß beide, also sah man die Windbretter am Altländer
// Bauernhaus und am Spreewaldhaus nur zur Hälfte von vorn. torus(…, { sz: 0.75 }) gab es gar nicht: Acht Reifen und Halstücher standen
// um ihren flachen Leib herum ab. rs und ts hießen seg und tube. Nichts davon meldet JavaScript, ESLint oder die Typprüfung.
//
// 1. An kleinen Beispielen: Die Suche findet eine Option, die niemand liest, auch hinter Kopien ({ ...o }), weiteren Aufrufen, einem
//    Import und einer umhüllten Methode (lathe.call), und schweigt, wo der Wert gespeichert oder sonst nicht zu verfolgen ist.
// 2. Ganz src/: jeder Aufruf mit { … } (rund 30.000), bei dem man am Quelltext sieht, was die Funktion liest.
// 3. Ganz src/: Keine Funktion bekommt den Platz in der Liste als Option, liste.map(stil) statt liste.map((hex) => stil(hex)) (A194).
import { fileURLToPath } from 'node:url';
import { leereOptionen } from './lib/optionen.mjs';
import { dateien } from './lib/quelltexte.mjs';
import { PUTZ } from '../src/world/xxl/dorf.js';
import { VORN } from '../src/world/xxl/vorgarten.js';
import { PUTZ as PUTZFARBEN, GARTENFARBEN } from '../src/world/kit/palette.js';
import { stil } from '../src/world/kit/stil.js';

const NUR = process.argv[2] ?? '';

// Ohne Wirkung und ohne Folgen: Da gilt ohnehin, was die Option sagt.
const HARMLOS = {
  'box.bottom': 'ein Kasten hat immer einen Boden',
  'frust.bottom': 'ein Stumpf hat immer einen Boden',
  'extrude.bottom': 'ein Zug durch einen Umriss ist ringsum zu',
  'lage.bottom': 'Kästen (Rostock)',
  'kasten.bottom': 'Kästen (Kleve)',
  'platten.bottom': 'Kästen (Flensburg)',
  'box.top': 'der Deckel steckt unter der Platte darüber (Brunnen)',
  'cyl.bot': 'ohne bottom ist er unten offen, wie gewollt (Mikrofonbrunnen)',
  'rbox.bot': 'ohne bottom ist er unten offen, wie gewollt (Mikrofonbrunnen)',
  'cyl.caps': 'bottom und top schließen ihn (Mdina)',
  'loft.crease': 'ohne smooth knickt er an jeder Kante',
  'win.licht': 'ob nachts Licht brennt, sagt das Fenster selbst (brennt)',
  'mensch.shirt': 'der Oberkörper hat die Farbe des Werkstoffs (Figuren aus Stein und Bronze)',
  'standbild.shirt': 'der Oberkörper hat die Farbe des Werkstoffs (Matrose)',
  'put.edge': 'die Karte fragt beim Zeichnen nicht danach',
  'drawDirSign.arrowShape': 'die Form kommt von der Tafel (arrowPanel), nicht vom Bild',
  'hits.x': 'das Rechteck wird nur längs geprüft',
  'makeFountain.heading': 'gedreht wird der fertige Brunnen (baueBrunnen)',
};

let fehler = 0;
let geprueft = 0;
const ok = (gut, text) => { geprueft++; if (!gut) { fehler++; if (fehler <= 40) console.error('FEHLER: ' + text); } };

// ---------- 1. Gegenprobe ----------
const probe = (texte) => leereOptionen(Object.keys(texte), { lies: (f) => texte[f] }).leer.map((l) => `${l.ruf}.${l.option}`).join(' ');
const TEIL = 'class Part { flach(a, n, o) { return o?.k; } quad(a, o) { return this.flach(a, o && o.beide ? 1 : 2, o); } }\n';
for (const [was, texte, soll] of [
  ['falsch geschrieben', { '/a.js': `${TEIL}new Part().quad(1, { k: 1, zwei: true });` }, 'quad.zwei'],
  ['richtig geschrieben', { '/a.js': `${TEIL}new Part().quad(1, { k: 1, beide: true });` }, ''],
  ['hinter einer Kopie', { '/a.js': 'const g = ({ a, b = 2 }) => a + b;\nconst f = (o) => g({ ...o, a: 1 });\nf({ b: 1, c: 2 });' }, 'f.c'],
  ['in einer Variablen', { '/a.js': 'function f(o = {}) { const oo = { ...o, x: 1 }; return oo.y; }\nf({ y: 1, z: 1 });' }, 'f.z'],
  ['aus einem anderen Modul', { '/a.js': 'export { f as g } from "./b.js";', '/b.js': 'export function f({ an }) { return an; }', '/c.js': 'import { g } from "./a.js";\ng({ an: 1, aus: 1 });' }, 'g.aus'],
  ['umhüllte Methode', { '/a.js': 'class P { lathe(x, o) { return o.seg + x; } }\nconst F = new P();\nconst { lathe } = F;\nF.lathe = (x, o) => lathe.call(F, x, { ...o, seg: 9 });\nF.lathe(1, { seg: 4, sec: 5 });' }, 'lathe.sec'],
  ['gespeichert', { '/a.js': 'const liste = [];\nfunction f(o) { liste.push(o); }\nf({ irgendwas: 1 });' }, ''],
  ['mit for … in gelesen', { '/a.js': 'function f(o) { for (const k in o) console.log(k); }\nf({ irgendwas: 1 });' }, ''],
  ['eine von zwei Methoden', { '/a.js': 'class A { ball(x, o) { return o.ws; } }\nclass B { ball(x, y) { return x * y; } }\nnew A().ball(1, { ws: 1, hs: 2 });' }, 'ball.hs'],
]) ok(probe(texte) === soll, `Gegenprobe „${was}“: gefunden „${probe(texte)}“, erwartet „${soll}“`);

const index = (texte) => leereOptionen(Object.keys(texte), { lies: (f) => texte[f] }).platz.map((l) => `${l.ruf}.${l.option}`).join(' ');
for (const [was, texte, soll] of [
  ['mit Vorgabe', { '/a.js': 'export function stil(hex, wand = false) { return wand ? hex : -hex; }', '/b.js': 'import { stil } from "./a.js";\n[1, 2].map(stil);' }, 'map(stil).wand'],
  ['nur der Eintrag', { '/a.js': 'const stil = (hex, wand = false) => (wand ? hex : -hex);\n[1, 2].map((hex) => stil(hex));' }, ''],
  ['der Platz ist gemeint', { '/a.js': 'const an = (v, i) => v * i;\n[1, 2].map(an);' }, ''],
  ['Array.from', { '/a.js': 'const los = (v, k = 2) => k;\nArray.from({ length: 3 }, los);' }, 'from(los).k'],
  ['gleicher Name in einem anderen Block', { '/a.js': '{ const p = (a, b = 1) => a * b; p(1); }\n{ const p = (a) => a; [1].map(p); }' }, ''],
]) ok(index(texte) === soll, `Gegenprobe Platz „${was}“: gefunden „${index(texte)}“, erwartet „${soll}“`);

// A194. Ein heller Putz wird auch an erster Stelle abgedunkelt. Eine
// helle Blüte bleibt auch weiter hinten in der Liste eine Blüte.
// Auch ein ausdrücklich vertauschter Wert für „wand“ fällt am Ergebnis auf.
for (const [name, roh, wand, ist] of [
  ['Dorfputz hell[0]', PUTZFARBEN.hell[0], true, PUTZ.hell[0]],
  ['Blumenbeet Mitte[4]', GARTENFARBEN.blumen[4], false, VORN.mitte.bluete[4]],
]) {
  const soll = stil(roh, wand);
  ok(soll !== stil(roh, !wand), `${name} unterscheidet Wand und Blüte nicht mehr`);
  ok(ist === soll, `${name} hat #${ist?.toString(16)} statt #${soll.toString(16)}`);
}

// ---------- 2. und 3. ganz src/ ----------
const WURZEL = fileURLToPath(new URL('../', import.meta.url));
const r = leereOptionen(dateien('src').map((f) => WURZEL + f), { nimm: (f) => f.includes(NUR) });
const gesehen = new Set();
for (const l of r.leer) {
  const name = `${l.ruf}.${l.option}`;
  gesehen.add(name);
  ok(HARMLOS[name], `${l.datei.slice(WURZEL.length)}:${l.zeile} gibt ${l.ruf}(…) die Option ${l.option} mit, die dort niemand liest (falsch geschrieben?)`);
}
for (const l of r.platz) ok(false, `${l.datei.slice(WURZEL.length)}:${l.zeile} ${l.ruf}: Den Platz in der Liste nimmt die Funktion für ${l.option}`);
if (!NUR) {
  for (const name of Object.keys(HARMLOS)) ok(gesehen.has(name), `Ausnahme ${name} gibt es nicht mehr, bitte streichen`);
  ok(r.geprueft > r.aufrufe * 0.85, `nur ${r.geprueft} von ${r.aufrufe} Aufrufen ließen sich verfolgen`);
}
console.log(`Optionen: ${r.geprueft} von ${r.aufrufe} Aufrufen mit { … } in ${r.dateien} Dateien verfolgt, ${r.leer.length} Angaben ohne Wirkung (${r.leer.filter((l) => !HARMLOS[`${l.ruf}.${l.option}`]).length} davon unbekannt)`);
console.log(`Optionen-Prüfstand: ${geprueft} Prüfungen, ${fehler} Fehler.`);
process.exit(fehler ? 1 : 0);
