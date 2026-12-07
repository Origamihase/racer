// Felder überdecken keine Methoden (Audit 5, Befund 2): node tools/klassen-test.mjs
//
// 1. Die ESLint-Regel tools/eslint/keine-feld-methode.js schlägt am Muster der Titelkarte vom 07.12.2026 an
//    (`this.pick = d.pick` neben pick(x, y)) und lässt die zwei erlaubten Muster durch (Binden, Setter).
// 2. Game und seine Teile (src/game/parts/, angehängt mit attachParts) sind über Dateien hinweg eine Klasse: Das sieht
//    ESLint je Datei nicht. Hier: Kein `this.x = …` in Game oder einem Teil überdeckt eine Methode von Game oder einem
//    der Teile. (Doppelte Methoden fängt attachParts schon beim Laden ab.)
import { readFileSync } from 'node:fs';
import { Linter } from 'eslint';
import * as espree from 'espree';
import keineFeldMethode from './eslint/keine-feld-methode.js';

let checks = 0;
let fails = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

// ---------- 1. die Regel selbst ----------
const linter = new Linter({ configType: 'flat' });
const lint = (code) =>
  linter.verify(code, [
    { languageOptions: { ecmaVersion: 2024, sourceType: 'module' }, plugins: { racer: { rules: { 'keine-feld-methode': keineFeldMethode } } }, rules: { 'racer/keine-feld-methode': 'error' } },
  ]);
const titelkarte = `export class MapScreen { mount(d) { this.pick = d.pick || null; } pick(x, y) { return x + y; } }`;
ok(lint(titelkarte).length === 1, 'Regel schlägt am Fehler der Titelkarte (this.pick neben pick()) nicht an');
ok(lint(`class A { pick = null; pick() {} }`).length === 1, 'Regel übersieht ein Klassenfeld neben der Methode');
ok(lint(`class A { constructor() { const f = () => { this.go = 1; }; f(); } go() {} }`).length === 1, 'Regel übersieht this in einer Pfeilfunktion');
ok(lint(`class A { constructor() { this.frame = this.frame.bind(this); } frame() {} }`).length === 0, 'Regel meldet das Binden this.x = this.x.bind(this)');
ok(lint(`class A { constructor() { this.n = true; } get n() { return 1; } set n(v) {} }`).length === 0, 'Regel meldet eine Zuweisung an einen Setter');
ok(lint(`class A { go() { function f() { this.go = 1; } return f; } }`).length === 0, 'Regel meldet this einer inneren function (nicht die Klasse)');
ok(lint(`class A { go() { return class B { constructor() { this.go = 1; } }; } }`).length === 0, 'Regel rechnet eine innere Klasse der äußeren zu');
ok(lint(`class A { static go() {} constructor() { this.go = 1; } }`).length === 0, 'Regel meldet ein Feld neben einer statischen Methode');

// ---------- 2. Game samt Teilen ----------
const game = src('src/game/game.js');
const attach = /attachParts\(Game, \[([^\]]+)\]\)/.exec(game);
ok(!!attach, 'attachParts(Game, [...]) nicht gefunden in src/game/game.js');
const partNames = attach ? attach[1].split(',').map((s) => s.trim()) : [];
const files = { Game: 'src/game/game.js' };
for (const p of partNames) {
  const m = new RegExp(`import \\{[^}]*\\b${p}\\b[^}]*\\} from '\\./([^']+)'`).exec(game);
  ok(!!m, `Import von ${p} nicht gefunden`);
  if (m) files[p] = 'src/game/' + m[1];
}
ok(partNames.length >= 5, `nur ${partNames.length} Teile von Game gefunden`);

function walk(n, f) {
  if (!n || typeof n.type !== 'string') return;
  f(n);
  for (const k in n) {
    const v = n[k];
    if (Array.isArray(v)) v.forEach((c) => walk(c, f));
    else if (v && typeof v.type === 'string') walk(v, f);
  }
}
/** Methoden, Setter und Zuweisungen an this einer Klasse (Name) in einem Quelltext */
function klasse(code, name) {
  const ast = espree.parse(code, { ecmaVersion: 2024, sourceType: 'module', loc: true });
  let cls = null;
  walk(ast, (n) => {
    if (n.type === 'ClassDeclaration' && n.id && n.id.name === name) cls = n;
  });
  const methods = new Map();
  const setters = new Set();
  const fields = [];
  if (!cls) return null;
  for (const m of cls.body.body) {
    if (m.key && m.key.type === 'Identifier' && !m.computed && !m.static) {
      if (m.type === 'MethodDefinition' && m.kind === 'method') methods.set(m.key.name, m.loc.start.line);
      if (m.type === 'MethodDefinition' && m.kind === 'set') setters.add(m.key.name);
      if (m.type === 'PropertyDefinition') fields.push([m.key.name, m.loc.start.line]);
    }
  }
  walk(cls.body, (a) => {
    if (a.type !== 'AssignmentExpression' || a.left.type !== 'MemberExpression' || a.left.computed || a.left.object.type !== 'ThisExpression') return;
    const r = a.right;
    const bind = r.type === 'CallExpression' && r.callee.type === 'MemberExpression' && r.callee.property && r.callee.property.name === 'bind';
    if (!bind) fields.push([a.left.property.name, a.loc.start.line]);
  });
  return { methods, setters, fields };
}
function pruefeGame(quellen) {
  const alle = new Map();
  const setters = new Set();
  const teile = [];
  for (const [name, file] of Object.entries(files)) {
    const k = klasse(quellen[name], name);
    if (!k) return [`Klasse ${name} nicht gefunden in ${file}`];
    for (const [m, l] of k.methods) alle.set(m, `${file}:${l}`);
    k.setters.forEach((s) => setters.add(s));
    teile.push([name, file, k]);
  }
  const treffer = [];
  for (const [name, file, k] of teile)
    for (const [f, l] of k.fields) if (alle.has(f) && !setters.has(f)) treffer.push(`${file}:${l} ${name}: this.${f} = … überdeckt die Methode ${f}() (${alle.get(f)})`);
  return treffer;
}
const quellen = Object.fromEntries(Object.entries(files).map(([n, f]) => [n, src(f)]));
const treffer = pruefeGame(quellen);
for (const t of treffer) ok(false, t);
// Gegenprobe: ein Feld in Game mit dem Namen einer Methode eines Teils muss anschlagen
const methodeEinesTeils = /\n  ([a-z]\w*)\(/.exec(quellen[partNames[0]])[1];
const kaputt = { ...quellen, Game: quellen.Game.replace(/constructor\(([^)]*)\) \{/, (m) => `${m}\n    this.${methodeEinesTeils} = 0;`) };
ok(pruefeGame(kaputt).some((t) => t.includes(`this.${methodeEinesTeils} =`)), `Gegenprobe: this.${methodeEinesTeils} = 0 in Game schlägt nicht an`);

console.log(`klassen-test: ${checks - fails}/${checks} Prüfungen gut (Game mit ${partNames.length} Teilen)`);
if (fails) process.exit(1);
