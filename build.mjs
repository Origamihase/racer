// Baut src/ zu docs/game.js (ein einziges klassisches Script, damit das Spiel
// auch per Doppelklick auf docs/index.html im Chrome läuft – ganz ohne Server). docs/game.js liegt nicht im Repo
// (.gitignore): Für GitHub Pages baut die CI es bei jedem Stand von main selbst.
import * as esbuild from 'esbuild';
import { execSync } from 'node:child_process';

// Stand des Builds (Fehlerkasten, src/ui/errorbox.js): in der CI der Commit, sonst der lokale, sonst „dev“
let build = process.env.GITHUB_SHA ? process.env.GITHUB_SHA.slice(0, 7) : '';
if (!build) {
  try {
    build = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch (e) {
    build = 'dev';
  }
}

const watch = process.argv.includes('--watch');

const options = {
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'iife',
  // Chrome 110 und Safari 16.0, also auch iPhone und iPad mit iOS 16.0–16.3 (Audit 9, Befund LF5, 16.12.2026): esbuild
  // senkt die static-Blöcke in den Klassen von three.js ab, die Safari erst ab 16.4 versteht – nur die Schreibweise,
  // gleiches Verhalten. Eine einzige Stelle, die ein Browser nicht versteht, verwirft dort das ganze Spiel
  // (tools/mindestbrowser-test.mjs). Safari 15 fehlen Funktionen, die das Spiel braucht (roundRect, structuredClone).
  target: ['chrome110', 'safari16'],
  minify: !watch,
  sourcemap: watch ? 'inline' : false,
  legalComments: 'none',
  outfile: 'docs/game.js',
  banner: {
    // (die erste Anweisung: ab hier läuft das Script; die Ladezeit-Marken ma:… davor messen Laden und Übersetzen)
    js: '/* Mini Adam – Navi ferngesteuert BrunnenTV XXL – gebaut aus src/ (npm run build). Enthält three.js (MIT). */\nself.performance && performance.mark && performance.mark(\'ma:run\');',
  },
  define: { __BUILD__: JSON.stringify(build) },
  logLevel: 'info',
};

if (watch) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  console.log('Beobachte src/ … (Strg+C zum Beenden)');
} else {
  await esbuild.build(options);
}
