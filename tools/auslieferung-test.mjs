// Was mit dem Spiel ausgeliefert wird (docs/ auf GitHub Pages), entstanden aus Code-Audit 11 (19.12.2026, Prüfer
// „lieferung“): node tools/auslieferung-test.mjs
// - D5: build.mjs bricht bei jeder Warnung von esbuild ab. Ein Name, den three.js nicht exportiert (`THREE.GibtEsNicht`,
//   nach einem Update oder vertippt), war nur eine Warnung „Import … will always be undefined“: game.js wurde
//   geschrieben, „Spiel bauen“ blieb grün, und der Spieler sah „… is not a constructor“. Geprüft: Das Spiel baut mit
//   den Optionen von build.mjs ohne Warnung, und bauen() wirft bei einer (Gegenprobe mit THREE.GibtEsNicht).
// - D1: Die MIT-Lizenz von three.js verlangt Copyright-Vermerk und Erlaubnistext in jeder Kopie; build.mjs warf den
//   Vermerk weg (legalComments 'none'), und „Über das Spiel“ nannte three.js nicht. Die ganze Art: Jedes Paket aus
//   node_modules, dessen Code im Bundle landet, steht in LIBRARIES (src/ui/nachweise.js) mit dem Wortlaut seiner
//   LICENSE; das Bundle trägt Vermerk und Erlaubnistext, und „Über das Spiel“ zeigt beides (am echten render_about).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { options, bauen } from '../build.mjs';
import { node, all, installDom } from './lib/fakedom.mjs';
import { LIBRARIES } from '../src/ui/nachweise.js';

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

// ---------- D1: Bibliotheken im Bundle mit Vermerk und Lizenztext ----------
const bundle = r ? r.outputFiles[0].text : '';
const pakete = r ? [...new Set(Object.keys(r.metafile.inputs).filter((f) => f.includes('node_modules/')).map((f) => {
  const teile = f.split('node_modules/').pop().split('/');
  return teile[0].startsWith('@') ? teile.slice(0, 2).join('/') : teile[0];
}))] : [];
ok(pakete.includes('three'), `Pakete im Bundle: [${pakete.join(', ')}] – three fehlt, liest der Prüfstand die Eingaben von esbuild richtig?`);
for (const p of pakete) ok(LIBRARIES.some((l) => l.pkg === p), `Paket ${p} steckt in game.js, fehlt aber in LIBRARIES (src/ui/nachweise.js): Copyright und Lizenztext müssen mit ausgeliefert werden`);
/** Absätze eines Lizenztexts, Zeilen eines Absatzes zu einer zusammengezogen. */
const absaetze = (t) => t.split(/\n\s*\n/).map((a) => a.replace(/\s+/g, ' ').trim()).filter(Boolean);
for (const l of LIBRARIES) {
  let datei = '';
  try {
    datei = readFileSync(join(ROOT, 'node_modules', l.pkg, 'LICENSE'), 'utf8');
  } catch {
    ok(false, `${l.pkg}: node_modules/${l.pkg}/LICENSE nicht lesbar`);
  }
  const soll = absaetze(datei);
  ok(JSON.stringify(soll) === JSON.stringify(l.licenseText), `${l.name}: licenseText weicht vom Wortlaut in node_modules/${l.pkg}/LICENSE ab (nach einem Update nachführen) – erster Unterschied: „${soll.find((a, i) => a !== l.licenseText[i]) ?? l.licenseText[soll.length]}“`);
  ok(soll.some((a) => a.includes(l.by.replace(/^Copyright /, ''))), `${l.name}: „${l.by}“ steht so nicht in LICENSE`);
  // (esbuild schreibt "…" in Zeichenketten als \"…\" oder in anderen Anführungszeichen, © als \xA9)
  const esc = (a) => a.replace(/[^ -~\n\t]/g, (c) => (c.charCodeAt(0) < 256 ? '\\x' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0') : '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')));
  for (const a of l.licenseText) ok([a, esc(a)].some((x) => bundle.includes(x) || bundle.includes(x.replace(/"/g, '\\"'))), `${l.name}: Absatz der Lizenz fehlt in game.js: „${a.slice(0, 60)}…“`);
  if (l.pkg !== 'three') continue;
  ok(/@license[\s\S]{0,80}Copyright 2010-\d{4} Three\.js Authors[\s\S]{0,40}SPDX-License-Identifier: MIT/.test(bundle), 'game.js: der Vermerk „@license Copyright … Three.js Authors / SPDX-License-Identifier: MIT“ von three.js fehlt (build.mjs, legalComments)');
}
// „Über das Spiel“ am echten render_about: Name, Copyright, Lizenz und der Lizenztext zum Aufklappen
{
  installDom();
  const { Menus } = await import('../src/ui/menus.js');
  const s = node('div');
  Object.create(Menus.prototype).render_about(s);
  const text = s.textContent;
  for (const l of LIBRARIES) {
    for (const t of [l.name, l.by, l.license, ...l.licenseText]) ok(text.includes(t), `Über das Spiel: „${t.slice(0, 60)}“ (${l.name}) fehlt`);
    const knopf = all(s).find((n) => n.tag === 'button' && n.dataset.action === 'credits' && n.textContent.includes(l.name));
    ok(!!knopf, `Über das Spiel: kein Knopf zum Aufklappen des Lizenztexts von ${l.name}`);
  }
}

console.log(fails ? `auslieferung-test: ${fails} von ${checks} Prüfungen FEHLGESCHLAGEN` : `auslieferung-test: alles grün (${checks} Prüfungen; game.js ${r ? (r.outputFiles[0].text.length / 1e6).toFixed(2) : '?'} MB ohne Warnung; Bibliotheken ${pakete.join(', ')} mit Lizenztext)`);
if (fails) process.exit(1);
