// ESLint (Audit 3, Befund 11): nur echte Fehlerquellen – unbenutzte Variablen, Tippfehler in Namen, verlorene Werte.
// Stil und Formatierung regelt das nicht. CI lässt `npm run lint` vor den Prüfständen laufen.
import js from '@eslint/js';
import globals from 'globals';
import keineFeldMethode from './tools/eslint/keine-feld-methode.js';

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
  // eigene Regeln (tools/eslint/): ein Feld überdeckt keine Methode gleichen Namens (Audit 5, Befund 2: Titelkarte 07.12.2026)
  {
    files: ['src/**', 'tools/**'],
    plugins: { racer: { rules: { 'keine-feld-methode': keineFeldMethode } } },
    rules: { 'racer/keine-feld-methode': 'error' },
  },
  // im Spiel keine Ausgaben in die Konsole (Audit 4, Befund 4: eine vergessene Debug-Zeile console.error ging mit auf
  // main, und Browser- und Welt-Probe werten jede Fehlermeldung der Konsole als Fehler); Warnungen bleiben erlaubt
  { files: ['src/**'], rules: { 'no-console': ['error', { allow: ['warn'] }] } },
  // im Spiel verdeckt kein innerer Name einen äußeren gleichen Namens (Audit 5, Befund 5: dieselbe Falle wie das Feld
  // this.pick, das die Methode pick verdeckte; 43 Stellen umbenannt, das gebaute Spiel blieb Byte für Byte gleich)
  { files: ['src/**'], rules: { 'no-shadow': 'error' } },
  {
    files: ['tools/**', 'build.mjs', '*.config.js'],
    languageOptions: { globals: { ...globals.node, ...globals.browser, __MA: 'readonly' } },
    // Prüfungen am Quelltext suchen oft genau so viele Leerzeichen, wie dort stehen
    rules: { 'no-regex-spaces': 'off' },
  },
];
