// Baut src/ zu docs/game.js (ein einziges klassisches Script, damit das Spiel
// auch per Doppelklick auf docs/index.html im Chrome läuft – ganz ohne Server). docs/game.js liegt nicht im Repo
// (.gitignore): Für GitHub Pages baut die CI es bei jedem Stand von main selbst.
import * as esbuild from 'esbuild';
import { execSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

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

export const options = {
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
  // die Lizenzvermerke der Bibliotheken bleiben, gesammelt am Ende (three.js: „@license Copyright 2010-2026 Three.js
  // Authors, SPDX-License-Identifier: MIT“); mit 'none' fehlten sie (Code-Audit 11, Befund D1, 19.12.2026). Den
  // Erlaubnistext der MIT-Lizenz zeigt „Über das Spiel“ (src/ui/nachweise.js).
  legalComments: 'eof',
  outfile: 'docs/game.js',
  banner: {
    // (die erste Anweisung: ab hier läuft das Script; die Ladezeit-Marken ma:… davor messen Laden und Übersetzen)
    js: '/* Mini Adam – Navi ferngesteuert BrunnenTV XXL – gebaut aus src/ (npm run build). Enthält three.js (MIT). */\nself.performance && performance.mark && performance.mark(\'ma:run\');',
  },
  define: { __BUILD__: JSON.stringify(build) },
  logLevel: 'info',
};

/**
 * Baut einmal (opts: die Optionen von esbuild, Standard die oben). Jede Warnung von esbuild ist ein Fehler (Code-Audit 11,
 * Befund D5, 19.12.2026): esbuild meldet etwa einen Namen, den three.js nicht (mehr) hat – `THREE.GibtEsNicht`, nach
 * einem Update oder vertippt –, nur als Warnung „Import … will always be undefined“ und schrieb game.js trotzdem; der
 * Schritt „Spiel bauen“ der CI blieb grün, und erst der Spieler sah „… is not a constructor“ im Fehlerkasten. Wirft
 * dann (game.js ist schon geschrieben, die CI bricht aber hier ab). tools/auslieferung-test.mjs prüft beides.
 */
export async function bauen(opts = options) {
  const r = await esbuild.build(opts);
  if (r.warnings.length) throw new Error(`esbuild meldet ${r.warnings.length} Warnung(en) – jede Warnung ist hier ein Fehler: ${r.warnings.map((w) => w.text).join(' | ')}`);
  return r;
}

// (als Modul geladen – von tools/auslieferung-test.mjs – baut es nichts, es gibt nur options und bauen her; realpath:
// Node lädt das Hauptmodul über seinen echten Pfad, argv[1] ist der Pfad wie aufgerufen, etwa über einen Link)
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  if (watch) {
    const ctx = await esbuild.context(options);
    await ctx.watch();
    console.log('Beobachte src/ … (Strg+C zum Beenden)');
  } else {
    try {
      await bauen();
    } catch (e) {
      console.error('✘ ' + e.message);
      process.exit(1);
    }
  }
}
