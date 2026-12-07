// Eigene ESLint-Regel (Audit 5, Befund 2): Ein Feld darf keine Methode gleichen Namens überdecken.
//
// Anlass (07.12.2026): PR #148 legte in src/ui/mapscreen.js `this.pick = d.pick` an. Die Klasse hatte schon die Methode
// pick(x, y), die den angetippten Ort sucht; das Feld verdeckte sie, und jeder Tipp auf die Titelkarte warf einen Fehler.
// Weder ESLint (no-dupe-class-members kennt nur zwei Methoden gleichen Namens) noch TypeScript (checkJs) melden das.
//
// Gemeldet wird in jeder Klasse:
//   - ein Klassenfeld `name = …` neben einer Methode name(),
//   - eine Zuweisung `this.name = …` irgendwo in der Klasse, wenn name() eine Methode der Klasse ist.
// Erlaubt bleiben die zwei Muster, die das mit Absicht tun: das Binden `this.name = this.name.bind(this)` und ein
// Setter (set name(v)), denn der fängt die Zuweisung ab. Zuweisungen in einer inneren Klasse zählen für jene.
// Für Game und seine Teile in src/game/parts/ (über Dateien hinweg) prüft dasselbe tools/klassen-test.mjs.

function methodsOf(cls) {
  const methods = new Map();
  const setters = new Set();
  for (const m of cls.body.body) {
    if (m.type !== 'MethodDefinition' || m.computed || m.key.type !== 'Identifier') continue;
    if (m.kind === 'method' && !m.static) methods.set(m.key.name, m);
    if (m.kind === 'set') setters.add(m.key.name);
  }
  return { methods, setters };
}

/** `this.name.bind(this)` (auch mit weiteren Argumenten) */
function isSelfBind(right, name) {
  return (
    right.type === 'CallExpression' &&
    right.callee.type === 'MemberExpression' &&
    !right.callee.computed &&
    right.callee.property.name === 'bind' &&
    right.callee.object.type === 'MemberExpression' &&
    right.callee.object.object.type === 'ThisExpression' &&
    !right.callee.object.computed &&
    right.callee.object.property.name === name
  );
}

export default {
  meta: {
    type: 'problem',
    docs: { description: 'Ein Feld (this.x = …, x = …) darf keine Methode x() derselben Klasse überdecken' },
    schema: [],
    messages: {
      feld: 'Das Feld „{{name}}“ überdeckt die Methode {{name}}() (Zeile {{line}}): eigener Name für das Feld (Audit 5, Befund 2).',
    },
  },
  create(context) {
    const stack = []; // je offene Klasse: { methods, setters }
    // Funktionen, deren this nicht die Klasse ist (function … {}), schieben eine leere Ebene
    const enterClass = (node) => stack.push(methodsOf(node));
    const leave = () => stack.pop();
    const report = (node, name) => {
      const top = stack[stack.length - 1];
      if (!top || !top.methods.has(name) || top.setters.has(name)) return;
      context.report({ node, messageId: 'feld', data: { name, line: top.methods.get(name).loc.start.line } });
    };
    return {
      ClassDeclaration: enterClass,
      ClassExpression: enterClass,
      'ClassDeclaration:exit': leave,
      'ClassExpression:exit': leave,
      FunctionDeclaration: () => stack.push(null),
      'FunctionDeclaration:exit': leave,
      FunctionExpression(node) {
        // Methoden der Klasse selbst sind FunctionExpressions unter MethodDefinition: dort bleibt this die Klasse
        stack.push(node.parent && node.parent.type === 'MethodDefinition' ? stack[stack.length - 1] : null);
      },
      'FunctionExpression:exit': leave,
      PropertyDefinition(node) {
        if (node.computed || node.static || node.key.type !== 'Identifier') return;
        report(node.key, node.key.name);
      },
      AssignmentExpression(node) {
        const l = node.left;
        if (l.type !== 'MemberExpression' || l.computed || l.object.type !== 'ThisExpression') return;
        if (isSelfBind(node.right, l.property.name)) return;
        report(l, l.property.name);
      },
    };
  },
};
