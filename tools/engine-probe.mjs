// Einmalige Messung (CI-Prüfung 08.12.2026): Startet das gebaute Spiel auch in WebKit (Safari, jedes iPhone) und Firefox?
// Kein Prüfstand: meldet nur, was passiert. Aufruf: node tools/engine-probe.mjs <webkit|firefox> [iphone]
import { webkit, firefox, devices } from 'playwright';
import { writeFileSync } from 'node:fs';
const [engine, geraet] = process.argv.slice(2);
const typ = engine === 'webkit' ? webkit : firefox;
const name = `${engine}${geraet ? '-' + geraet : ''}`;
const log = (s) => console.log(`[${name}] ${s}`);
const fehler = [];
const browser = await typ.launch(engine === 'firefox' ? { firefoxUserPrefs: { 'webgl.force-enabled': true, 'webgl.disabled': false, 'webgl.enable-webgl2': true, 'gfx.webrender.software': true } } : {});
const ctxOpt = geraet === 'iphone' ? { ...devices['iPhone 15'] } : { viewport: { width: 640, height: 360 } };
const page = await (await browser.newContext(ctxOpt)).newPage();
page.on('pageerror', (e) => fehler.push(`Seitenfehler: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') fehler.push(`Konsole: ${m.text().slice(0, 300)}`); });
const schritt = async (was, f) => {
  const t0 = Date.now();
  try { const r = await f(); log(`✓ ${was} (${((Date.now() - t0) / 1000).toFixed(1)} s)${r ? ' – ' + r : ''}`); return true; }
  catch (e) { log(`✗ ${was}: ${String(e.message).split('\n')[0].slice(0, 300)}`); return false; }
};
let ok = await schritt('Seite laden', () => page.goto('http://127.0.0.1:8080/index.html?debug', { timeout: 60_000 }).then(() => ''));
ok = ok && await schritt('Titelbild', async () => {
  await page.waitForFunction(() => window.__MA && __MA.state === 'title', null, { timeout: 240_000, polling: 500 });
  return page.evaluate(() => { const gl = __MA.renderer.getContext(); return `${gl.constructor.name}, ${gl.getParameter(gl.VERSION)}, ${__MA.renderer.info.programs.length} Programme`; });
});
ok = ok && await schritt('Fahrt starten', async () => {
  await page.evaluate(() => { __MA.tips?.stop?.(); __MA.start(); __MA.skipIntro(); });
  await page.waitForFunction(() => __MA.state === 'drive', null, { timeout: 120_000, polling: 500 });
});
ok = ok && await schritt('Wagen fährt 5 m', async () => {
  const km = await page.evaluate(() => __MA.game.odometer);
  await page.waitForFunction((a) => __MA.game.odometer > a + 5, km, { timeout: 240_000, polling: 500 });
  return page.evaluate(() => `${(__MA.game.player.speed * 3.6).toFixed(0)} km/h`);
});
await schritt('Bild', async () => { const b = await page.screenshot(); writeFileSync(`engine-${name}.png`, b); return `${b.length} Bytes`; });
log(`Fehler der Seite: ${fehler.length}`);
for (const f of [...new Set(fehler)].slice(0, 15)) log(`  ${f}`);
log(ok && !fehler.length ? 'ERGEBNIS: läuft' : 'ERGEBNIS: Probleme');
await browser.close();
