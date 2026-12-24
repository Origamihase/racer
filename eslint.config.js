// ESLint (Audit 3, Befund 11): nur echte Fehlerquellen – unbenutzte Variablen, Tippfehler in Namen, verlorene Werte.
// Stil und Formatierung regelt das nicht. CI lässt `npm run lint` vor den Prüfständen laufen.
import js from '@eslint/js';
import globals from 'globals';
import keineFeldMethode from './tools/eslint/keine-feld-methode.js';
import zuVieleArgumente from './tools/eslint/zu-viele-argumente.js';

export default [
  { ignores: ['docs/**', 'node_modules/**', 'tools/_*.mjs', 'tools/map/cache/**'] },
  js.configs.recommended,
  // die erzeugten Kartendaten tragen eigene Kommentare für andere Werkzeuge
  { linterOptions: { reportUnusedDisableDirectives: 'off' } },
  {
    languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: { ...globals.browser } },
    rules: {
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', ignoreRestSiblings: true, varsIgnorePattern: '^_' }],
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-constant-condition': ['error', { checkLoops: false }],
    },
  },
  // eigene Regeln (tools/eslint/): ein Feld überdeckt keine Methode gleichen Namens (Audit 5, Befund 2: Titelkarte 07.12.2026);
  // kein Aufruf gibt einer Funktion derselben Datei mehr Werte, als sie nimmt (Code-Audit 11, R2-T1: die Toleranz in
  // minus-test fiel still weg)
  {
    files: ['src/**', 'tools/**'],
    plugins: { racer: { rules: { 'keine-feld-methode': keineFeldMethode, 'zu-viele-argumente': zuVieleArgumente } } },
    rules: { 'racer/keine-feld-methode': 'error', 'racer/zu-viele-argumente': 'error' },
  },
  // im Spiel keine Ausgaben in die Konsole (Audit 4, Befund 4: eine vergessene Debug-Zeile console.error ging mit auf
  // main, und Browser- und Welt-Probe werten jede Fehlermeldung der Konsole als Fehler); Warnungen bleiben erlaubt
  { files: ['src/**'], rules: { 'no-console': ['error', { allow: ['warn'] }] } },
  // im Spiel verdeckt kein innerer Name einen äußeren gleichen Namens (Audit 5, Befund 5: dieselbe Falle wie das Feld
  // this.pick, das die Methode pick verdeckte; 43 Stellen umbenannt, das gebaute Spiel blieb Byte für Byte gleich)
  { files: ['src/**'], rules: { 'no-shadow': 'error' } },
  // zwei Fallen, die nach Absicht aussehen (Audit 9, Befund JM1, 16.12.2026): sort() mit Zufall als Vergleich mischt
  // nicht – die Vergleichsfunktion ist ungültig, die Reihenfolge Sache der Engine, und V8 holte das älteste Mitglied des
  // Fanclubs bis 3× so oft in den Chor wie die anderen; wie viele Zufallszahlen die Sortierung verbraucht, hängt
  // ebenfalls an der Engine. Und `!a === b` heißt (!a) === b, gemeint ist fast immer !(a === b); `!!a === b` bleibt.
  {
    files: ['src/**', 'tools/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.property.name=/^(sort|toSorted)$/] > :matches(ArrowFunctionExpression, FunctionExpression)[params.length<2]",
          message: 'Kein Vergleich in sort() ohne zwei Werte – zum Mischen shuffle(liste, zufall) aus src/util.js (Audit 9, JM1).',
        },
        {
          selector: "BinaryExpression[operator=/^[!=]==?$/] > UnaryExpression.left[operator='!'][argument.operator!='!']",
          message: '`!a === b` vergleicht (!a) mit b – gemeint ist meist !(a === b) oder a !== b; so schreiben, wie es gemeint ist (Audit 9, JM1).',
        },
        // (Rüttel-Probe, 22.12.2026: „Job erledigt ✅“ stand zweimal in elf Sekunden im Chat, als zwei Jobs kurz
        // nacheinander fertig waren)
        {
          selector: "CallExpression[callee.property.name='chat'] > CallExpression:first-child[callee.name='pick']",
          message: 'Eine Zeile für den Chat holt chatLine(vorrat). pick merkt sich nicht, was eben schon dastand, und derselbe Satz kommt zweimal kurz nacheinander.',
        },
        // (24.12.2026: Die Lärmschutzwand stand beim Laden mit einer Form ohne jede Angabe da und behielt deren Programm)
        {
          selector: ":matches(NewExpression[callee.property.name=/Mesh$/], AssignmentExpression[left.property.name='geometry']) NewExpression[callee.property.name='BufferGeometry'][arguments.length=0]",
          message: 'Ein Netz ohne Form bekommt leereForm() aus src/world/kit/shapes.js: Ohne Normalen übersetzt three.js ein anderes Programm, und das Material behält es, wenn die richtige Form kommt.',
        },
      ],
    },
  },
  {
    files: ['tools/**', 'build.mjs', '*.config.js'],
    languageOptions: { globals: { ...globals.node, ...globals.browser, __MA: 'readonly' } },
    // Prüfungen am Quelltext suchen oft genau so viele Leerzeichen, wie dort stehen
    rules: { 'no-regex-spaces': 'off' },
  },
];
