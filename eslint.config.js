// ESLint (Audit 3, Befund 11): nur echte Fehlerquellen – unbenutzte Variablen, Tippfehler in Namen, verlorene Werte.
// Stil und Formatierung regelt das nicht. CI lässt `npm run lint` vor den Prüfständen laufen.
import js from '@eslint/js';
import globals from 'globals';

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
  {
    files: ['tools/**', 'build.mjs', '*.config.js'],
    languageOptions: { globals: { ...globals.node, ...globals.browser, __MA: 'readonly' } },
    // Prüfungen am Quelltext suchen oft genau so viele Leerzeichen, wie dort stehen
    rules: { 'no-regex-spaces': 'off' },
  },
];
