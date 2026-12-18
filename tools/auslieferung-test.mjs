// Was mit dem Spiel ausgeliefert wird (docs/ auf GitHub Pages), entstanden aus Code-Audit 11 (19.12.2026, Prüfer
// „lieferung“): node tools/auslieferung-test.mjs
// - D5: build.mjs bricht bei jeder Warnung von esbuild ab. Ein Name, den three.js nicht exportiert (`THREE.GibtEsNicht`,
//   nach einem Update oder vertippt), war nur eine Warnung „Import … will always be undefined“: game.js wurde
//   geschrieben, „Spiel bauen“ blieb grün, und der Spieler sah „… is not a constructor“. Geprüft: Das Spiel baut mit
//   den Optionen von build.mjs ohne Warnung, und bauen() wirft bei einer (Gegenprobe mit THREE.GibtEsNicht).
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { options, bauen } from '../build.mjs';

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (cond) return;
  fails++;
  console.error('FEHLER: ' + msg);
}
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(ROOT);

// ---------- D5: keine Warnung beim Bauen, und eine Warnung bricht ab ----------
// (wie build.mjs, nur im Speicher: Kein Prüfstand schreibt nach docs/, das Pages-Artefakt ist das gebaute Bundle)
const leise = { ...options, write: false, logLevel: 'silent', metafile: true };
let r = null;
try {
  r = await bauen(leise);
} catch (e) {
  ok(false, `build.mjs: ${e.message}`);
}
ok(!!r && r.warnings.length === 0, `build.mjs: esbuild meldet ${r?.warnings.length} Warnung(en)`);
{
  const { entryPoints: _, ...ohneEingang } = leise;
  let geworfen = null;
  try {
    await bauen({
      ...ohneEingang,
      stdin: { contents: "import * as THREE from 'three';\nconsole.warn(new THREE.GibtEsNicht());\n", resolveDir: ROOT, sourcefile: 'gegenprobe.js' },
    });
  } catch (e) {
    geworfen = e;
  }
  ok(geworfen && /will always be undefined/.test(geworfen.message), `Gegenprobe: bauen() wirft bei „THREE.GibtEsNicht“ nicht (${geworfen?.message ?? 'kein Fehler'})`);
}

console.log(fails ? `auslieferung-test: ${fails} von ${checks} Prüfungen FEHLGESCHLAGEN` : `auslieferung-test: alles grün (${checks} Prüfungen; game.js ${r ? (r.outputFiles[0].text.length / 1e6).toFixed(2) : '?'} MB ohne Warnung)`);
if (fails) process.exit(1);
