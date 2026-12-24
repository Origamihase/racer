// OMI als Bilddatei, für alle, die docs/omi.svg (das Zeichen im Browser-Tab) nicht anzeigen können:
//
//   docs/omi-96.png     dasselbe Bild für den Tab in Safari vor Version 26, das kein SVG als Zeichen kennt
//   docs/omi-180.png    für den Home-Bildschirm von iPhone und iPad: derselbe Kopf vor blauem Himmel
//
//   node tools/favicon.mjs           schreibt beide nach docs/ (nach jeder Änderung an docs/omi.svg)
//   node tools/favicon.mjs ordner    woandershin (zum Ansehen, bevor es die alten ersetzt)
//
// Gezeichnet wird OMI nur in docs/omi.svg. Dass die Bilder dazu passen, prüft tools/auslieferung-test.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const DOCS = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs');
const ZIEL = resolve(process.argv[2] ?? DOCS);
const OMI = readFileSync(join(DOCS, 'omi.svg'), 'utf8');

/** OMIs Kopf vor blauem Himmel, bis an den Rand gemalt: Die runden Ecken schneidet das iPhone selbst, Durchsichtiges füllt es schwarz. */
const HOME = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60">
  <defs>
    <linearGradient id="himmel" x2="0" y2="1"><stop stop-color="#3c8ae0"/><stop offset="1" stop-color="#bfe0fb"/></linearGradient>
  </defs>
  <path d="M0 0h60v60H0z" fill="url(#himmel)"/>
  ${OMI.replace('<svg ', '<svg x="7" y="7" width="46" height="46" ')}
</svg>`;

const browser = await chromium.launch();
for (const [datei, bild, breite] of [['omi-96.png', OMI, 96], ['omi-180.png', HOME, 180]]) {
  const page = await browser.newPage({ viewport: { width: breite, height: breite }, deviceScaleFactor: 1 });
  await page.setContent(`<style>body { margin: 0 } body > svg { display: block; width: ${breite}px; height: ${breite}px }</style>${bild}`);
  const png = await page.screenshot({ type: 'png', omitBackground: true });
  writeFileSync(join(ZIEL, datei), png);
  console.log(`${join(ZIEL, datei)}: ${breite} × ${breite}, ${(png.length / 1024).toFixed(1)} KB`);
  await page.close();
}
await browser.close();
