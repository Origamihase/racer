// Firefox auf dem Rechner, als Teil der Nacht und lokal (#540, Punkt 2.7).
// npm run build && npx playwright install firefox && xvfb-run -a node tools/firefox-probe.mjs
// Unter Linux braucht WebGL 2 den virtuellen Bildschirm auch ohne Grafikkarte.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { firefox } from 'playwright';
import { zeigtFehler } from './lib/konsole.mjs';
import { spielserver } from './lib/spielserver.mjs';

const docs = fileURLToPath(new URL('../docs/', import.meta.url));
const server = await spielserver(docs);
const browser = await firefox.launch({ headless: false });
const fehler = new Set();
const NAV = { waitUntil: 'commit', timeout: 90_000 };
const bisTitel = { timeout: 180_000, polling: 500 };
const neueSeite = async (b, width, height) => {
  const page = await b.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => fehler.add(e.message));
  page.on('console', (m) => { if (zeigtFehler(m)) fehler.add(m.text()); });
  page.on('crash', () => fehler.add('Seite abgestürzt'));
  return page;
};
const losfahren = async (page) => {
  await page.click('.screen-title [data-action="start"]', { timeout: bisTitel.timeout });
  await page.waitForFunction(() => ['charge', 'drive'].includes(__MA.state), null, bisTitel);
  await page.evaluate(() => __MA.skipIntro());
  await page.waitForFunction(() => __MA.state === 'drive', null, bisTitel);
};
try {
  const page = await neueSeite(browser, 800, 450);
  const pruefe = async (wo, p = page) => {
    assert.equal(await p.locator('.errbox').isVisible(), false, wo + ' mit Fehlerkasten');
    assert.equal(fehler.size, 0, wo + ' mit Fehlern');
    console.log('✓ ' + wo);
  };
  const gespeichert = () => page.evaluate(() => JSON.parse(localStorage.getItem('mini-adam-tesla-navi-v1')));

  await page.goto(server.origin + '/index.html?debug', NAV);
  await page.waitForFunction(() => window.__MA && __MA.state === 'title', null, bisTitel);
  const gl = await page.evaluate(() => {
    __MA.tips?.stop?.();
    const c = __MA.renderer.getContext();
    return c.getParameter(c.VERSION);
  });
  assert.match(gl, /WebGL 2/);
  await pruefe('Titel mit Firefox ' + browser.version() + ' und ' + gl);

  await page.click('.screen-title [data-action="karte"]');
  await page.locator('.screen-karte:not(.hidden) canvas').first().waitFor({ state: 'visible' });
  assert.equal(await page.evaluate(() => __MA.menus.current), 'karte');
  await page.keyboard.press('Escape');
  await losfahren(page);
  const start = await page.evaluate(() => __MA.game.odometer);
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction((d) => __MA.game.odometer > d + 5, start, bisTitel);
  await page.keyboard.up('ArrowUp');
  await pruefe('Karte, Losfahren und Gasgeben');

  // Ab hier nur noch die Bilder an den Halten zeichnen. Wie in der Szenenprobe bleibt das Gebotsfenster
  // zu, damit niemand noch im letzten Moment den Zielort wechselt. Die Ankunft übernimmt das Spiel.
  await page.evaluate(() => {
    const m = __MA;
    m.frozen = true;
    m.xxl.auto = true;
    m.xxl.target('Gelnhausen');
    for (let i = 0; i < 9; i++) {
      if (!m.xxl.warpTo('spot', 60, 40000)) break;
      if (m.trip.section.place === m.trip.target && m.trip.section.kind === 'stadt') return;
      m.xxl.warp(2);
    }
    throw new Error('Brunnenplatz von Gelnhausen nicht erreicht');
  });
  const fahreBis = async (halt, max) => {
    const sek = await page.evaluate(([art, frist]) => {
      const m = __MA;
      for (let t = 0; t <= frist; t++) {
        const da = art === 'weiter' ? !m.tv.on && m.tv.released && m.state === 'drive' : m[art].on;
        if (da) {
          m.step(1 / 30);
          if (m.renderer.getContext().isContextLost()) throw new Error('WebGL-Kontext verloren');
          return t;
        }
        if (!m.game.running) throw new Error(art + ': Stream bereits beendet, Treffer ' + m.game.player.hits);
        m.xxl.auto = true;
        m.game.T.bid = Math.max(99, m.game.T.bid);
        m.step(1, 1 / 30, false);
      }
      return null;
    }, [halt, max]);
    assert.notEqual(sek, null, halt + ' nicht erreicht');
  };
  await fahreBis('tv', 60);
  await pruefe('BrunnenTV in Gelnhausen');
  await fahreBis('weiter', 120);
  assert.ok(await page.evaluate(() => {
    __MA.xxl.target('Petersberg');
    __MA.game.akku.planStop();
    const halt = __MA.trip.nextRest();
    if (!halt?.planned) return false;
    // Die kurze Probe prüft den Halt selbst. Auf der ganzen Strecke ab Gelnhausen
    // kann der Stream schon vorher nach drei Remplern enden. Der Schaden bleibt aktiv.
    if (halt.m > 250) __MA.xxl.warp(halt.m - 250);
    return __MA.trip.nextRest()?.planned === true;
  }), 'Kein Ladestopp geplant');
  await fahreBis('stop', 240);
  await pruefe('Ladestopp');

  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  const alt = await gespeichert();
  assert.ok(alt?.pending?.distance > 0 && Number.isFinite(alt.pending.money), 'Zwischenstand fehlt');
  await page.reload(NAV);
  await page.waitForFunction((n) => window.__MA && __MA.state === 'title' && __MA.save.stats.runs > n, alt.stats.runs, bisTitel);
  const neu = await gespeichert();
  assert.equal(neu.stats.runs, alt.stats.runs + 1, 'Streamzahl nach dem Neuladen');
  assert.ok(!neu.pending, 'Stream noch offen');
  assert.equal(Math.round(neu.wallet * 100), Math.round((alt.wallet + alt.pending.money) * 100), 'Guthaben in Cent');
  await pruefe('Neuladen und genau eine Buchung');

  // Strenger Schutz vor Fingerabdrücken (im Mullvad- und im Tor-Browser immer an): viel kleinere Grenzen für die Grafik. Im
  // breiten Fenster war die Welt dort ganz schwarz, im schmalen fehlten Wiese, Häuser und Bäume (#697, src/karg.js).
  // Das fertige Bild darf dort niemand lesen, der Browser gibt nur Rauschen heraus. Also zählt, was er beim Zeichnen ablehnt.
  const streng = await firefox.launch({ headless: false, firefoxUserPrefs: { 'privacy.resistFingerprinting': true } });
  try {
    const eng = await neueSeite(streng, 1920, 600);
    await eng.goto(server.origin + '/index.html?debug', NAV);
    await eng.waitForFunction(() => window.__MA && __MA.state === 'title', null, bisTitel);
    const [werte, texturen, kante] = await eng.evaluate(() => {
      __MA.tips?.stop?.();
      const c = __MA.renderer.getContext();
      return [c.MAX_VARYING_VECTORS, c.MAX_TEXTURE_IMAGE_UNITS, c.MAX_TEXTURE_SIZE].map((k) => c.getParameter(k));
    });
    assert.ok(werte < 15 && texturen < 16, `Der Schutz begrenzt die Grafik nicht mehr: ${werte} Übergabewerte, ${texturen} Texturen`);
    await losfahren(eng);
    const bild = await eng.evaluate(() => {
      const r = __MA.renderer;
      const c = r.getContext();
      __MA.frozen = true;
      __MA.step(1, 1 / 30, false);
      for (let i = 0; i < 9 && c.getError(); i++);
      __MA.step(1 / 30);
      return {
        fehler: c.getError(),
        kante: Math.max(c.drawingBufferWidth, c.drawingBufferHeight),
        programme: r.info.programs.length,
        kaputt: r.info.programs.filter((p) => !c.getProgramParameter(p.program, c.LINK_STATUS)).map((p) => p.name || p.type),
      };
    });
    assert.deepEqual(bild.kaputt, [], 'Strenger Schutz: Diese Shader nimmt der Browser nicht');
    assert.equal(bild.fehler, 0, 'Strenger Schutz: Fehler beim Zeichnen');
    assert.ok(bild.kante <= kante, `Strenger Schutz: Das Bild ist ${bild.kante} Punkte breit, erlaubt sind ${kante}`);
    await pruefe(`Strenger Schutz vor Fingerabdrücken: ${bild.programme} Shader mit höchstens ${werte} Übergabewerten und ${texturen} Texturen, Bild ${bild.kante} von ${kante} Punkten`, eng);
  } finally {
    await streng.close();
  }
} finally {
  for (const e of fehler) console.error(e);
  server.close();
  await browser.close();
}
