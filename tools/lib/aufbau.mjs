// Abhängigkeiten und Umfang der Spiellogik. Der Parser kommt wie für die Browserprobe mit ESLint.
import { readFileSync, readdirSync } from 'node:fs';
import { posix } from 'node:path';
import { parse } from 'espree';

const FUNKTION = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);
const ZWEIG = new Set(['IfStatement', 'ConditionalExpression', 'LogicalExpression', 'CatchClause',
  'ForStatement', 'ForInStatement', 'ForOfStatement', 'DoWhileStatement', 'WhileStatement']);
const NAME = (n) => n?.name ?? n?.value;

function bestimmt(n) {
  if (!n) return false;
  switch (n.type) {
    case 'Literal': return true;
    case 'TemplateLiteral': return !n.expressions.length;
    case 'UnaryExpression': return bestimmt(n.argument);
    case 'ObjectExpression': return n.properties.every((p) => p.type === 'Property' && !p.computed && bestimmt(p.value));
    case 'ArrayExpression': return n.elements.every(bestimmt);
    default: return false;
  }
}

// Reine Tabellen dürfen wachsen. Schon eine Berechnung, ein Import oder ein Aufruf zählt als Code.
function daten(n) {
  if (n.type === 'ExportNamedDeclaration' || n.type === 'ExportDefaultDeclaration') return n.declaration && daten(n.declaration);
  return n.type === 'VariableDeclaration' ? n.kind === 'const' && n.declarations.every((d) => bestimmt(d.init)) : bestimmt(n);
}

export function messen(pfad, text) {
  const ast = parse(text, { ecmaVersion: 'latest', sourceType: 'module', loc: true, tokens: true });
  const zeilen = text.split(/\r?\n/).length - Number(text.endsWith('\n') || !text);
  const code = new Uint32Array(zeilen + 1);
  for (const t of ast.tokens) code[t.loc.start.line] = 1;
  for (let i = 1; i <= zeilen; i++) code[i] += code[i - 1];
  delete ast.tokens;
  const module = new Set();
  const funktionen = [];
  let zweige = 0;
  function besuch(n, oben, ort) {
    if (!n || typeof n.type !== 'string') return;
    if (ZWEIG.has(n.type) || (n.type === 'SwitchCase' && n.test)) zweige++;
    if (n.source && ['ImportDeclaration', 'ImportExpression', 'ExportAllDeclaration', 'ExportNamedDeclaration'].includes(n.type)) {
      const ziel = n.source.value;
      if (typeof ziel !== 'string') throw Error(pfad + ': dynamischer Import ohne festen Pfad');
      module.add(ziel.startsWith('.') ? posix.join(posix.dirname(pfad), ziel) : ziel);
    }
    if (n.type === 'ClassDeclaration' || n.type === 'ClassExpression') ort = NAME(n.id) || NAME(oben.id) || 'Klasse';
    if (FUNKTION.has(n.type)) {
      const name = NAME(n.id) ?? NAME(oben.key) ?? NAME(oben.id) ?? NAME(oben.left?.property) ?? NAME(oben.left) ?? '(anonym)';
      ort = ort ? ort + '.' + name : String(name);
      const anfang = n.loc.start.line;
      funktionen.push({ name: ort, anfang, zeilen: code[n.loc.end.line] - code[anfang - 1] });
    }
    for (const k in n) {
      const v = n[k];
      if (Array.isArray(v)) {
        for (const kind of v) besuch(kind, n, ort);
      } else if (v?.type) besuch(v, n, ort);
    }
  }
  besuch(ast, null, '');
  funktionen.sort((a, b) => b.zeilen - a.zeilen);
  return { pfad, zeilen, zweige, daten: ast.body.length > 0 && ast.body.every(daten), funktionen,
    laengste: funktionen[0]?.zeilen ?? 0, module: [...module].sort() };
}

export function bestand(wurzel = '.') {
  function ordner(pfad) {
    return readdirSync(posix.join(wurzel, pfad), { withFileTypes: true }).flatMap((f) => {
      const name = posix.join(pfad, f.name);
      if (f.isDirectory()) return ordner(name);
      return f.isFile() && /\.m?js$/.test(f.name) ? [name] : [];
    });
  }
  return ordner('src').sort().map((p) => messen(p, readFileSync(posix.join(wurzel, p), 'utf8')));
}

// Der Schlüssel einer alten großen Funktion enthält Datei, Klasse und umgebende Funktion.
// Zwei gleichnamige Funktionen müssen beide in ihre bisherigen Größen passen.
export function grenzen(dateien) {
  return Object.fromEntries(dateien.map((d) => [d.pfad, d.daten ? null :
    [d.zeilen, d.laengste, d.zweige, d.module.length, ...d.funktionen.filter((f) => f.zeilen > 200).map((f) => [f.name, f.zeilen])]]));
}

export function schicht(von, nach) {
  return /^src\/(map|game)\//.test(von) && /^src\/(world|ui)\//.test(nach);
}

export function pruefen(dateien, stand, ausnahmen) {
  const fehler = [];
  const index = new Map(dateien.map((d) => [d.pfad, d]));
  const fertig = new Set();
  const stapel = new Set();
  function folge(p) {
    if (fertig.has(p)) return;
    if (stapel.has(p)) {
      fehler.push('Kreis: ' + [...stapel, p].slice([...stapel].indexOf(p)).join(' → '));
      return;
    }
    stapel.add(p);
    for (const ziel of index.get(p).module) {
      if (schicht(p, ziel) && !ausnahmen.get(p + ' → ' + ziel)?.trim()) fehler.push('Schicht: ' + p + ' → ' + ziel);
      if (index.has(ziel)) folge(ziel);
      else if (ziel.startsWith('src/')) fehler.push('Fehlendes Modul: ' + p + ' → ' + ziel);
    }
    stapel.delete(p);
    fertig.add(p);
  }
  for (const d of dateien) {
    folge(d.pfad);
    if (d.daten) continue;
    const [max, laengste, zweige, anzahl, ...gross] = stand[d.pfad] ?? [800, 200, Infinity, Infinity];
    const grenze = (art, wert, erlaubt) => {
      if (wert > erlaubt) fehler.push(d.pfad + ': ' + art + ' ' + wert + ' > ' + erlaubt);
    };
    grenze('Zeilen', d.zeilen, max);
    grenze('Längste Funktion', d.laengste, laengste);
    grenze('Verzweigungen', d.zweige, zweige);
    grenze('Module', d.module.length, anzahl);
    for (const f of d.funktionen) {
      if (f.zeilen <= 200) break;
      const i = gross.findIndex(([name]) => name === f.name);
      const alt = i >= 0 ? gross.splice(i, 1)[0][1] : 200;
      grenze(f.name + ' in Zeile ' + f.anfang, f.zeilen, alt);
    }
  }
  return fehler;
}
