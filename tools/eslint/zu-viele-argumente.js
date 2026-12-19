// Eigene ESLint-Regel (Code-Audit 11, Runde 2, Befund T1): Ein Aufruf gibt einer eigenen Funktion nicht mehr Werte, als
// sie nimmt.
//
// Anlass (19.12.2026): tools/minus-test.mjs prüfte die Zeit am Guthaben und am Rand mit `near(pop.t, a.t1, 0.05)` –
// near war aber `(a, b) => Math.abs(a - b) < 1e-6`: Die gemeinte Toleranz von 0,05 s fiel still weg, die Prüfung
// verlangte 1e-6 s. JavaScript wirft bei einem Wert zu viel nicht; ESLint von Haus aus meldet es nicht.
//
// Gemeldet wird ein Aufruf name(…) mit mehr Werten als Parametern, wenn name in derselben Datei eindeutig eine Funktion
// ist: eine function-Deklaration oder ein const mit einer Pfeil- oder function-Funktion. Nicht gemeldet: Funktionen mit
// Rest-Parameter (...rest) oder mit `arguments`, Aufrufe mit Spread (f(...xs)), Methoden und eingeführte Funktionen
// (die prüft die Regel nicht über Dateien hinweg).

function fnOf(variable) {
  if (!variable || variable.defs.length !== 1) return null;
  const d = variable.defs[0];
  if (d.type === 'FunctionName' && d.node.type === 'FunctionDeclaration') return d.node;
  if (d.type === 'Variable' && d.parent.kind === 'const' && d.node.id.type === 'Identifier' && d.node.init && /^(ArrowFunctionExpression|FunctionExpression)$/.test(d.node.init.type)) return d.node.init;
  return null;
}

function usesArguments(fn, sourceCode) {
  if (fn.type === 'ArrowFunctionExpression') return false;
  const scope = sourceCode.scopeManager.acquire(fn);
  const a = scope && scope.set.get('arguments');
  return !!(a && a.references.length);
}

export default {
  meta: {
    type: 'problem',
    docs: { description: 'Ein Aufruf gibt einer Funktion derselben Datei nicht mehr Werte, als sie Parameter hat' },
    schema: [],
    messages: {
      viele: '{{name}}() nimmt {{n}} Werte, bekommt hier {{m}}: Der Rest fällt still weg (Code-Audit 11, R2-T1).',
    },
  },
  create(context) {
    const sc = context.sourceCode;
    return {
      CallExpression(node) {
        if (node.callee.type !== 'Identifier' || node.arguments.some((a) => a.type === 'SpreadElement')) return;
        let v = null;
        for (let s = sc.getScope(node); s && !v; s = s.upper) v = s.set.get(node.callee.name) || null;
        const fn = fnOf(v);
        if (!fn || fn.params.some((p) => p.type === 'RestElement') || usesArguments(fn, sc)) return;
        if (node.arguments.length > fn.params.length) {
          context.report({ node, messageId: 'viele', data: { name: node.callee.name, n: fn.params.length, m: node.arguments.length } });
        }
      },
    };
  },
};
