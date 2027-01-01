// Optionen, die niemand liest: F.quad(…, { zwei: true }) legt eine Fläche, die man nur von vorn sieht, denn quad kennt nur beide.
// Nichts meldet das: Der Aufruf gilt, der Wert verfällt still. So fehlte am Altländer Bauernhaus eine Hälfte der Windbretter, und der
// Goldreif um den ovalen Sockel des Markranzens (sz, torus kannte es nicht) stand vorn und hinten zehn Zentimeter ab.
//
// Gelesen wird der Quelltext, nicht das Spiel: Zu jedem Aufruf mit { … } gehört eine Funktion (oder mehrere, wenn eine Methode an
// mehreren Stellen so heißt), und deren Parameter wird verfolgt: in Muster ({ a, b = 1 }), Zugriffe (o.a), Kopien ({ ...o }) und
// weitere Aufrufe. Entkommt er (gespeichert, zurückgegeben, mit for … in gelesen), sagt die Prüfung zu diesem Aufruf nichts.
//
// Dazu das Gegenstück, eine Option, die niemand meint: liste.map(stil) reicht auch den Platz in der Liste weiter, und stil(hex,
// wand = false) nahm ihn für wand. So war von jeder Liste die erste Farbe keine Wand und alle anderen waren eine. Gemeldet wird eine
// Funktion, die so aufgerufen wird und deren zweiter Wert eine Vorgabe hat: Wer den Platz wirklich meint, gibt keine.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { Linter } from 'eslint';

const istFn = (n) => n?.type === 'FunctionDeclaration' || n?.type === 'FunctionExpression' || n?.type === 'ArrowFunctionExpression';
const schluessel = (p) => p.key.name ?? String(p.key.value);
/** Methoden, die einer Funktion neben dem Eintrag auch seinen Platz in der Liste geben (Array.from: an zweiter Stelle). */
const JE_EINTRAG = new Set(['map', 'forEach', 'filter', 'flatMap', 'some', 'every', 'find', 'findIndex', 'findLast', 'findLastIndex', 'from']);
/** Namen, die auch eingebaute Objekte haben (liste.push): Da sagt der Name nicht, wessen Methode es ist. */
const EINGEBAUT = new Set([Array, Map, Set, String, Object, Promise, Function, Number, Float32Array].flatMap((k) => [...Object.getOwnPropertyNames(k.prototype), ...Object.getOwnPropertyNames(k)]));

/**
 * dateien: Pfade der Module. Ergebnis: { dateien, aufrufe, geprueft, leer, platz } mit leer = [{ datei, zeile, ruf, option }] und
 * platz = [{ datei, zeile, ruf, option }]: Der Platz in der Liste landet in dieser Option.
 * nimm(datei): welche Aufrufe gezählt werden (die Funktionen kommen aus allen).
 */
export function leereOptionen(dateien, { nimm = () => true, lies = (f) => readFileSync(f, 'utf8') } = {}) {
  const linter = new Linter({ configType: 'flat' });
  const module = new Map();
  const methoden = new Map(); // Name → [Ausdruck …]
  const gelesen = new Map(); // Name → [Funktion …] oder null
  const rufe = [];
  const jeEintrag = [];
  const merke = (name, n) => (methoden.has(name) ? methoden.get(name).push(n) : methoden.set(name, [n]));
  for (const datei of dateien) {
    const text = lies(datei);
    const fehler = linter.verify(text, [{ files: ['**/*'], languageOptions: { ecmaVersion: 'latest', sourceType: 'module' } }], { filename: 'x.js' }).find((m) => m.fatal);
    if (fehler) throw new Error(`${datei}:${fehler.line} ${fehler.message}`);
    const { ast, scopeManager, visitorKeys } = linter.getSourceCode();
    const m = { datei, text, ast, scopeManager, holt: new Map(), gibt: new Map(), alle: [] };
    module.set(datei, m);
    // Wortliste, Kommentare und die Lage jedes Knotens braucht danach niemand. Mit ihnen belegte ganz src/ über 2 GB, und Node bricht
    // ohne eigene Vorgabe genau dort ab (1.1.2027, aufgefallen an der Rüttel-Probe).
    ast.tokens = ast.comments = null;
    const gang = (n, eltern) => {
      n.parent = eltern;
      n.m = m;
      if (n.type === 'Property' || n.type === 'CallExpression') n.zeile = n.loc.start.line;
      n.loc = n.range = null;
      if ((n.type === 'MethodDefinition' || n.type === 'PropertyDefinition' || (n.type === 'Property' && eltern.type === 'ObjectExpression')) && !n.computed && n.value) merke(schluessel(n), n.value);
      if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && !n.left.computed) merke(n.left.property.name, n.right);
      if (n.type === 'CallExpression' && n.arguments.some((a) => a.type === 'ObjectExpression') && nimm(datei)) rufe.push(n);
      if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && JE_EINTRAG.has(n.callee.property.name) && nimm(datei)) jeEintrag.push(n);
      for (const k of visitorKeys[n.type] ?? []) {
        const kind = n[k];
        if (Array.isArray(kind)) for (const x of kind) x && gang(x, n);
        else if (kind) gang(kind, n);
      }
    };
    gang(ast, null);
    const pfad = (s) => resolve(dirname(datei), s.source.value);
    for (const s of ast.body) {
      if (s.type === 'ImportDeclaration' && s.source.value.startsWith('.')) for (const x of s.specifiers) m.holt.set(x.local.name, [pfad(s), x.type === 'ImportSpecifier' ? x.imported.name : x.type === 'ImportNamespaceSpecifier' ? '*' : 'default']);
      if (s.type === 'ExportNamedDeclaration' && !s.declaration) for (const x of s.specifiers) m.gibt.set(x.exported.name, s.source ? [pfad(s), x.local.name] : [null, x.local.name]);
      if (s.type === 'ExportAllDeclaration' && !s.exported) m.alle.push(pfad(s));
    }
  }
  // Name → Variable, aus den Bereichen von ESLint
  const variable = new Map();
  for (const m of module.values()) for (const s of m.scopeManager.scopes) for (const r of s.references) if (r.resolved) variable.set(r.identifier, r.resolved);

  /** Die Funktionen hinter einem Ausdruck oder einer Variablen: [fn …] oder null, wenn man es am Quelltext nicht sieht. */
  const ausdruck = (n, tief) => {
    if (istFn(n)) return [n];
    if (n.type === 'Identifier') return variable.has(n) ? ausVariable(variable.get(n), tief + 1) : null;
    if (n.type !== 'ConditionalExpression') return null;
    const [a, b] = [ausdruck(n.consequent, tief + 1), ausdruck(n.alternate, tief + 1)];
    return a && b ? [...a, ...b] : null;
  };
  const ausModul = (datei, name, tief) => {
    const m = module.get(datei);
    if (!m || tief > 9) return null;
    const [woher, wie] = m.gibt.get(name) ?? [null, name];
    if (woher) return ausModul(woher, wie, tief + 1);
    const v = m.scopeManager.globalScope.childScopes[0]?.set.get(wie);
    if (v) return ausVariable(v, tief + 1);
    for (const a of m.alle) {
      const r = ausModul(a, name, tief + 1);
      if (r) return r;
    }
    return null;
  };
  const ausVariable = (v, tief) => {
    const d = v.defs[0];
    if (!d || v.defs.length > 1 || tief > 9) return null;
    if (d.type === 'FunctionName') return [d.node];
    if (d.type === 'ImportBinding') {
      const woher = d.node.m.holt.get(v.name);
      return woher ? ausModul(...woher, tief + 1) : null;
    }
    if (d.type !== 'Variable' || !d.node.init || v.references.some((r) => r.isWrite() && !r.init)) return null;
    if (d.node.id.type === 'Identifier') return ausdruck(d.node.init, tief + 1);
    // const { lathe } = F: die Methode dieses Namens
    const feld = d.node.id.properties?.find((p) => p.type === 'Property' && !p.computed && (p.value.left ?? p.value).name === v.name);
    return feld ? methodenVon(schluessel(feld)) : null;
  };
  const ziele = ({ callee: k }) => {
    if (k.type === 'Identifier') return variable.has(k) ? ausVariable(variable.get(k), 0) : null;
    if (k.type !== 'MemberExpression' || k.computed) return null;
    if (k.object.type === 'Identifier') {
      const woher = k.object.m.holt.get(k.object.name);
      if (woher?.[1] === '*') return ausModul(woher[0], k.property.name, 0);
    }
    return methodenVon(k.property.name);
  };
  /** Alle Methoden eines Namens: in Klassen, in { … } und als Zuweisung (game.onMood = adamMood), soweit man sie am Quelltext sieht. */
  const methodenVon = (name) => {
    if (EINGEBAUT.has(name)) return null;
    if (!gelesen.has(name)) {
      gelesen.set(name, null); // (sie verweisen aufeinander: F.lathe = … lathe.call(F, …))
      const fns = [];
      for (const n of methoden.get(name) ?? []) {
        fns.push(...(ausdruck(n, 0) ?? []));
      }
      gelesen.set(name, fns.length ? [...new Set(fns)] : null);
    }
    return gelesen.get(name);
  };

  // Knoten: was mit einem Parameter geschieht. liest: seine Optionen, weiter: wohin er wandert, offen: er entkommt, zahl: er ist gar
  // keine Sammlung von Optionen (damit wird gerechnet), fehlt: Die Funktion hat an dieser Stelle keinen Parameter.
  const knoten = new Map();
  const knotenVon = (fn, i) => {
    if (!knoten.has(fn)) knoten.set(fn, []);
    const liste = knoten.get(fn);
    if (!liste[i]) {
      const k = (liste[i] = { liest: new Set(), weiter: [], offen: false, zahl: false, fehlt: false });
      const rest = fn.params.findIndex((p) => p.type === 'RestElement');
      if (rest >= 0 && i >= rest) k.offen = true;
      else if (fn.params[i]) ziel(k, fn.params[i]);
      else if (fn.type !== 'ArrowFunctionExpression' && /\barguments\b/.test(fn.m.text.slice(fn.start, fn.end))) k.offen = true;
      else k.fehlt = true;
    }
    return liste[i];
  };
  /** Der Wert landet in einem Muster, einer Variablen oder einem Feld. */
  const ziel = (k, p) => {
    if (p.type === 'AssignmentPattern') ziel(k, p.left);
    else if (p.type === 'ArrayPattern') k.zahl = true;
    else if (p.type === 'ObjectPattern') {
      for (const e of p.properties) {
        if (e.type === 'RestElement') ziel(k, e.argument);
        else if (e.computed) k.offen = true;
        else k.liest.add(schluessel(e));
      }
    } else if (p.type === 'Identifier') {
      let n = p;
      let v = variable.get(p);
      while (!v && (n = n.parent)) v = p.m.scopeManager.getDeclaredVariables(n).find((x) => x.name === p.name);
      // (eine exportierte Variable lesen auch andere Module)
      if (!v || (v.scope.type === 'module' && v.references.some((r) => r.isWrite() && !r.init))) k.offen = true;
      else if (!(k.variablen ??= new Set()).has(v)) {
        k.variablen.add(v);
        for (const r of v.references) if (r.isRead()) fluss(k, r.identifier);
      }
    } else k.offen = true;
  };
  /** Wohin geht der Wert des Ausdrucks e? */
  const fluss = (k, e) => {
    const p = e.parent;
    switch (p.type) {
      case 'MemberExpression':
        if (p.object !== e) k.zahl = true;
        else if (!p.computed) k.liest.add(p.property.name);
        else if (p.property.type === 'Literal') k.liest.add(String(p.property.value));
        else k.offen = true;
        return;
      case 'VariableDeclarator':
        return ziel(k, p.id);
      case 'AssignmentPattern':
        return ziel(k, p.left);
      case 'AssignmentExpression':
        if (p.operator !== '=' && !/^(\?\?|\|\||&&)=$/.test(p.operator)) k.zahl = true;
        else ziel(k, p.left);
        if (p.parent.type !== 'ExpressionStatement') fluss(k, p);
        return;
      case 'ConditionalExpression':
        return p.test === e ? undefined : fluss(k, p);
      case 'LogicalExpression':
        return p.left === e && p.operator === '&&' ? undefined : fluss(k, p);
      case 'SequenceExpression':
        return p.expressions.at(-1) === e ? fluss(k, p) : undefined;
      case 'SpreadElement':
        if (p.parent.type === 'ObjectExpression') fluss(k, p.parent);
        else k.offen = true;
        return;
      case 'CallExpression': {
        const i = p.arguments.indexOf(e);
        // fn.call(wer, a, b): dieselbe Funktion, eine Stelle weiter vorn
        const uebers = p.callee.type === 'MemberExpression' && p.callee.property.name === 'call' ? p.callee.object : null;
        const fns = i < 0 || p.arguments.slice(0, i).some((a) => a.type === 'SpreadElement') ? null : ziele(uebers ? { callee: uebers } : p);
        if (fns) k.weiter.push([fns, uebers ? i - 1 : i]);
        else k.offen = true;
        return;
      }
      case 'UnaryExpression':
        if (!/^(!|typeof|void)$/.test(p.operator)) k.zahl = true;
        return;
      case 'BinaryExpression':
        if (p.operator === 'in' && p.right === e && p.left.type === 'Literal') k.liest.add(String(p.left.value));
        else if (p.operator === 'in' || p.operator === 'instanceof') k.offen = true;
        else if (!/^[!=]==?$/.test(p.operator)) k.zahl = true;
        return;
      case 'TemplateLiteral':
      case 'UpdateExpression':
        k.zahl = true;
        return;
      case 'IfStatement':
      case 'WhileStatement':
      case 'ExpressionStatement':
        return;
      default:
        k.offen = true;
    }
  };
  /** Alle Optionen, die die Funktionen fns an Stelle i lesen, auch über weitere Aufrufe: Set oder null (nicht zu sagen). */
  const bekannt = (fns, i) => {
    const out = new Set();
    const besucht = new Set();
    const offen = [[fns, i]];
    let erster = true;
    while (offen.length) {
      const [liste, j] = offen.pop();
      // Mehrere Methoden gleichen Namens: Die, die an dieser Stelle eine Zahl erwarten oder gar nichts, sind nicht gemeint.
      let kn = liste.map((fn) => knotenVon(fn, j));
      const echt = kn.filter((k) => !k.zahl && !k.fehlt);
      if (echt.length) kn = echt;
      else if (erster && kn.some((k) => k.zahl)) return null;
      erster = false;
      for (const k of kn) {
        if (besucht.has(k)) continue;
        besucht.add(k);
        if (k.offen) return null;
        k.liest.forEach((x) => out.add(x));
        offen.push(...k.weiter);
      }
    }
    return out;
  };
  let [aufrufe, geprueft] = [0, 0];
  const leer = [];
  for (const n of rufe) {
    n.arguments.forEach((a, i) => {
      if (a.type !== 'ObjectExpression' || n.arguments.slice(0, i).some((x) => x.type === 'SpreadElement')) return;
      aufrufe++;
      const fns = ziele(n);
      const liest = fns && bekannt(fns, i);
      if (!liest) return;
      geprueft++;
      for (const e of a.properties) {
        if (e.type !== 'Property' || e.computed || liest.has(schluessel(e))) continue;
        leer.push({ datei: n.m.datei, zeile: e.zeile, ruf: n.callee.property?.name ?? n.callee.name, option: schluessel(e) });
      }
    });
  }
  const platz = [];
  for (const n of jeEintrag) {
    const ruf = n.callee.property.name;
    const fn = n.arguments[ruf === 'from' ? 1 : 0];
    if (fn?.type !== 'Identifier') continue;
    for (const f of ausdruck(fn, 0) ?? []) if (f.params[1]?.type === 'AssignmentPattern') platz.push({ datei: n.m.datei, zeile: n.zeile, ruf: `${ruf}(${fn.name})`, option: f.params[1].left.name ?? '…' });
  }
  return { dateien: module.size, aufrufe, geprueft, leer, platz };
}
