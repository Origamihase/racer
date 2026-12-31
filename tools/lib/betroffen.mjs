// Lokale Auswahl für npm test -- --betroffen. Anders als bei der Rüttel-Probe
// zählen auch Spielmodule und als Text gelesene Dateien. Kein Modul ausführen,
// auch nicht für --liste. Alle Pfade wie bei git ab der Wurzel mit /.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as espree from 'espree';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const name = (knoten) => knoten?.name ?? knoten?.property?.name;

// Ein Teil wird erst beim Lauf bekannt (Schleife, Parameter eines Helfers).
// Lieber alle passenden Dateien berücksichtigen als einen Leser übersehen.
function muster(pfad) {
  const teile = pfad.split('*').map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return new RegExp('^' + teile.join('.*') + '$');
}

function abfragen(datei, text) {
  const importe = new Set();
  const lesen = [];
  const konstanten = new Map();
  const leser = new Set(['readFileSync']);
  const helfer = new Map();
  const aufrufe = new Map();
  const pfad = (n, parameter, wert) => {
    const teil = (k) => pfad(k, parameter, wert);
    if (!n) return '*';
    if (typeof n.value === 'string') return n.value;
    if (n.type === 'Identifier') return n.name === parameter ? wert : konstanten.get(n.name) ?? '*';
    if (n.type === 'TemplateLiteral') return n.quasis.map((q, i) => (i ? teil(n.expressions[i - 1]) : '') + q.value.cooked).join('');
    if (n.type === 'BinaryExpression' && n.operator === '+') return teil(n.left) + teil(n.right);
    if (n.object?.type === 'MetaProperty' && name(n) === 'url') return '/' + datei;
    if (n.type === 'MemberExpression' && name(n) === 'href') return teil(n.object);
    if (n.arguments) {
      const [a, b] = n.arguments;
      switch (name(n.callee)) {
        case 'URL': {
          const basis = teil(b);
          const relativ = teil(a);
          // Bei import.meta.url kann der dynamische Teil mit ../ aus dem
          // Modulordner herausführen (abspannzahlen liest so src/game).
          // Einen eigenen Basisordner wie in main-source.mjs beibehalten.
          if (relativ.startsWith('*') && basis === '/' + datei) return relativ;
          return posix.join(basis.endsWith('/') ? basis : posix.dirname(basis), relativ);
        }
        case 'join': return posix.join(...n.arguments.map(teil));
        case 'resolve': return posix.resolve('/', ...n.arguments.map(teil));
        case 'dirname': return posix.dirname(teil(a));
        case 'fileURLToPath': return teil(a);
      }
    }
    return '*';
  };
  const liest = (pfad) => lesen.push(muster(posix.normalize(pfad).replace(/^\//, '')));
  function besuche(n, eltern) {
    if (!n?.type) return;
    if (n.type === 'ImportDeclaration') {
      for (const s of n.specifiers) if (s.imported?.name === 'readFileSync') leser.add(s.local.name);
    }
    if (n.source && /^(ImportDeclaration|ImportExpression|ExportNamedDeclaration|ExportAllDeclaration)$/.test(n.type)) {
      const ziele = n.source.type === 'ConditionalExpression' ? [n.source.consequent, n.source.alternate] : [n.source];
      for (const z of ziele) {
        const ziel = pfad(z).split(/[?#]/)[0];
        if (ziel.startsWith('.')) importe.add(posix.join(posix.dirname(datei), ziel));
        else if (ziel.startsWith('/')) importe.add(ziel.slice(1)); // new URL(..., import.meta.url)
        else if (ziel.includes('*')) importe.add('*');
      }
    }
    if (n.type === 'VariableDeclarator' && n.id.name && n.init) {
      // Lokale Kurzformen wie const src = f => readFileSync(new URL('../src/' + f, ...)).
      // Für unbekannte Argumente bleibt das Muster für das ganze Verzeichnis.
      const fn = n.init;
      if (fn.type === 'ArrowFunctionExpression' && fn.params[0]?.name && leser.has(name(fn.body.callee))) {
        helfer.set(fn.body, { id: n.id.name, parameter: fn.params[0].name });
        aufrufe.set(n.id.name, new Set());
      } else if (eltern.kind === 'const') {
        konstanten.set(n.id.name, konstanten.has(n.id.name) ? '*' : pfad(fn));
      }
    }
    if (n.type === 'CallExpression' && leser.has(name(n.callee)) && !helfer.has(n)) liest(pfad(n.arguments[0]));
    if (n.type === 'Identifier' && eltern.id !== n && aufrufe.has(n.name)) {
      aufrufe.get(n.name).add(eltern.callee === n ? pfad(eltern.arguments[0]) : '*');
    }
    for (const kind of Object.values(n)) {
      if (Array.isArray(kind)) kind.forEach((k) => besuche(k, n));
      else if (kind?.type) besuche(kind, n);
    }
  }
  besuche(espree.parse(text, { ecmaVersion: 'latest', sourceType: 'module' }));
  for (const [aufruf, { id, parameter }] of helfer) {
    const args = aufrufe.get(id);
    for (const wert of args.size ? args : ['*']) liest(pfad(aufruf.arguments[0], parameter, wert));
  }
  return { importe, lesen };
}

// Den Graphen einmal einlesen. Über die Rückrichtung erreicht jede Änderung
// ihre Prüfstände, auch über mehrere Helfer und in einem Kreis von Importen.
export function abhaengigkeiten(namen, root = ROOT) {
  const verwendetVon = new Map();
  const leser = new Map();
  const dynamisch = new Map();
  const einlesen = (datei) => {
    if (leser.has(datei) || !/\.[cm]?js$/.test(datei) || datei.startsWith('../')) return;
    let text;
    try {
      text = readFileSync(join(root, datei), 'utf8');
    } catch (e) {
      if (e.code === 'ENOENT') return; // Auch der gelöschte Import hat Aufrufer.
      throw e;
    }
    const daten = abfragen(datei, text);
    leser.set(datei, daten.lesen);
    for (const ziel of daten.importe) {
      if (ziel.includes('*')) {
        dynamisch.set(muster(ziel), datei);
        continue;
      }
      if (!verwendetVon.has(ziel)) verwendetVon.set(ziel, []);
      verwendetVon.get(ziel).push(datei);
      einlesen(ziel);
    }
  };
  for (const n of namen) einlesen('tools/' + n + '-test.mjs');
  // Ein dynamischer Import kann der einzige Weg zu einem weiteren Helfer sein.
  // Auch dann seine eigenen Importe verfolgen.
  if (dynamisch.size) {
    const dateien = [];
    for (const ordner of ['src', 'tools']) {
      const dir = join(root, ordner);
      if (!existsSync(dir)) continue;
      for (const f of readdirSync(dir, { recursive: true })) {
        if (/\.[cm]?js$/.test(f)) dateien.push(posix.join(ordner, f.replaceAll('\\', '/')));
      }
    }
    // Der Iterator erfasst auch Muster, die erst beim Einlesen dazukommen.
    // Jede Datei wird höchstens einmal eingelesen, auch bei Importkreisen.
    for (const m of dynamisch.keys()) for (const d of dateien) if (m.test(d)) einlesen(d);
  }
  const finde = (start) => {
    const menge = new Set(start);
    for (const d of menge) {
      for (const p of verwendetVon.get(d) ?? []) menge.add(p);
      if (/\.[cm]?js$/.test(d)) for (const [m, p] of dynamisch) if (m.test(d)) menge.add(p);
    }
    return new Set(namen.filter((n) => menge.has('tools/' + n + '-test.mjs')));
  };
  return (dateien) => {
    const liest = [];
    for (const [d, muster] of leser) if (muster.some((m) => dateien.some((f) => m.test(f)))) liest.push(d);
    return { leser: finde(liest), betroffen: finde([...dateien, ...liest]) };
  };
}
