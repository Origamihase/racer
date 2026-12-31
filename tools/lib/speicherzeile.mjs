// Speicher voll – wo der Hinweis steht (Code-Audit 11, Runde 2, Befund V2, 19.12.2026): Die Zeile „Spielstand wird nicht
// gespeichert“ stand fest unten rechts am Rand, auf Handy und Tablet über den Pedalen, OMIs Untertiteln und dem untersten
// Knopf der Pause. Der Eigentümer entschied „Menüs fest, Fahrt kurz als Toast“ und wollte ein ⓘ hinter der Zeile, das
// den Fehler erklärt. Diese Teile nutzt tools/browser-smoke.mjs im Schritt „Speicher voll“ (Desktop und Touch); sie
// laufen auch für sich: node tools/lib/speicherzeile.mjs (braucht docs/game.js und Playwright).

/** In der Seite: localStorage mit fremden Schlüsseln füllen, bis nichts mehr hineinpasst (die Bilder des Albums vorher weg). */
export function speicherFuellen() {
  localStorage.removeItem('mini-adam-tesla-navi-v1-bilder');
  let chunk = 'x'.repeat(1 << 20);
  let n = 0;
  while (chunk.length > 16) {
    try {
      localStorage.setItem('smoke-fremd-' + n, chunk);
      n++;
    } catch (e) {
      chunk = chunk.slice(chunk.length / 2);
    }
  }
}

/**
 * In der Seite: die Zeile im offenen Menü messen. Ergebnis { menu, probleme: [...] } – leer, wenn sie dasteht, ganz im
 * Fenster, von nichts verdeckt (an ihren Rändern und am ⓘ trifft ein Tipp die Zeile) und auf nichts, was frei im
 * Fenster schwebt (absolut, fest oder klebend gesetzt: Ecken-Schilder, Vollbild, Knöpfe der Karte, Touch-Knöpfe, die
 * Zeile am Rand); die Zeile am Rand steht im Menü nicht. Mit der Erklärung (erklaerung: true): Sie steht da, „Schließen“
 * ist zu sehen und hat den Fokus.
 */
export function zeileMessen(erklaerung = false) {
  const scr = document.querySelector('.screens.active .screen:not(.hidden)');
  const probleme = [];
  if (!scr) return { menu: null, probleme: ['kein Menü offen'] };
  const menu = scr.className.replace(/.*screen-(\w+).*/, '$1');
  // Menüs fahren ein (Titel: titlein, 0,8 s aus 30 px links; Karten: cardin) – gemessen wird, wo sie stehen bleiben,
  // wie tools/sicht-check.js settle. Auf dem Server (SwiftShader) zeichnete die Seite in den 400 ms nach dem Wechsel kein
  // Bild, titlein stand noch am Anfang, und die Zeile im Titel lag bei −7 px: „Zeile -7,185,327,248 nicht ganz im
  // Fenster 390 × 844“ (CI-Lauf 50485851080, 19.12.2026; Code-Audit 11 R16-D2). Endlose Animationen bleiben, wie sie sind.
  for (const a of scr.getAnimations({ subtree: true })) {
    try {
      if (a.effect && a.effect.getComputedTiming().endTime < Infinity) a.finish();
    } catch (e) {
      /* läuft schon nicht mehr */
    }
  }
  const shown = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const ecke = document.querySelector('.speicher-hinweis');
  if (ecke && shown(ecke)) probleme.push('die Zeile am Rand steht auch im Menü');
  const z = scr.querySelector('.speicher-zeile');
  const info = z && z.querySelector('.speicher-info');
  if (!z || !info) return { menu, probleme: [...probleme, 'keine Zeile mit ⓘ im Menü'] };
  if (!/Spielstand wird nicht gespeichert/.test(z.textContent)) probleme.push('Text fehlt: ' + z.textContent);
  const fmt = (b) => [b.left, b.top, b.right, b.bottom].map(Math.round).join(',');
  const box = scr.querySelector('.speicher-erklaerung');
  // (offen: Die Karte ist an den Anfang der Erklärung gerollt, die Zeile darf dann aus dem Bild sein)
  if (erklaerung) {
    const zu = box && box.querySelector('.speicher-zu');
    if (!zu) return { menu, probleme: [...probleme, 'ⓘ öffnet keine Erklärung'] };
    const rz = zu.getBoundingClientRect();
    const e = document.elementFromPoint((rz.left + rz.right) / 2, (rz.top + rz.bottom) / 2);
    if (e !== zu && !zu.contains(e)) probleme.push(`„Schließen“ ${fmt(rz)} ist nicht zu sehen (dort: ${e ? e.tagName.toLowerCase() + '.' + e.className : 'nichts'})`);
    if (document.activeElement !== zu) probleme.push('„Schließen“ hat nicht den Fokus');
    if (!/Was ist passiert\?/.test(box.textContent) || !/Was hilft\?/.test(box.textContent)) probleme.push('Erklärung ohne Text');
    return { menu, probleme };
  }
  if (box) probleme.push('Die Erklärung steht da, ohne dass jemand aufs ⓘ getippt hat');
  const r = z.getBoundingClientRect();
  const W = innerWidth;
  const H = innerHeight;
  if (r.left < -0.5 || r.top < -0.5 || r.right > W + 0.5 || r.bottom > H + 0.5) probleme.push(`Zeile ${fmt(r)} nicht ganz im Fenster ${W} × ${H}`);
  const ri = info.getBoundingClientRect();
  const mx = (r.left + r.right) / 2;
  const my = (r.top + r.bottom) / 2;
  for (const [x, y] of [[r.left + 5, my], [r.right - 5, my], [mx, r.top + 5], [mx, r.bottom - 5], [(ri.left + ri.right) / 2, (ri.top + ri.bottom) / 2]]) {
    const e = document.elementFromPoint(x, y);
    if (!e || !z.contains(e)) probleme.push(`bei ${Math.round(x)},${Math.round(y)} liegt ${e ? e.tagName.toLowerCase() + '.' + e.className : 'nichts'} über der Zeile`);
  }
  const ov = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
  for (const e of [...scr.querySelectorAll('*'), ...document.querySelectorAll('.touch button, .speicher-hinweis')]) {
    if (e.tagName === 'CANVAS' || z.contains(e) || e.contains(z) || !shown(e)) continue;
    if (!['absolute', 'fixed', 'sticky'].includes(getComputedStyle(e).position)) continue;
    if (ov(e.getBoundingClientRect(), r)) probleme.push(`Zeile ${fmt(r)} liegt auf ${e.tagName.toLowerCase()}.${e.className} ${fmt(e.getBoundingClientRect())}`);
  }
  return { menu, probleme };
}

/**
 * Touch (Handy hochkant und quer): Speicher voll, ein Stream – in der Fahrt keine Zeile am Rand, sondern ein Hinweis oben,
 * höchstens einer im Stream; in Pause, Karte, Abspann und Titel die Zeile mit ⓘ, nirgends verdeckt und auf nichts; das ⓘ
 * öffnet die Erklärung (Tipp), Esc schließt sie, das Menü bleibt. Ergebnis: Liste der Befunde (leer = gut) und was
 * gemessen wurde.
 */
export async function speicherVollTouch(browser, seite, { NAV = { waitUntil: 'commit', timeout: 90_000 }, fehler = [], bild = null } = {}) {
  const formate = [[390, 844], [844, 390]];
  const befunde = [];
  const gemessen = [];
  const ctx = await browser.newContext({ viewport: { width: formate[0][0], height: formate[0][1] }, isMobile: true, hasTouch: true });
  try {
    const page = await ctx.newPage();
    page.on('pageerror', (e) => fehler.push(`Seitenfehler (Speicher voll auf Touch): ${e.message}`));
    await page.goto(seite, NAV);
    await page.waitForFunction(() => window.__MA && __MA.state === 'title', null, { timeout: 240_000, polling: 500 });
    await page.evaluate(speicherFuellen);
    // ein Stream, angehalten im Takt der Prüfung; der erste Zwischenstand nach 1 s passt nicht mehr hinein
    const fahrt = await page.evaluate(() => {
      __MA.frozen = true;
      __MA.tips?.stop?.();
      __MA.start();
      __MA.skipIntro();
      for (let i = 0; i < 300 && __MA.state !== 'drive'; i++) __MA.step(1 / 30, 1 / 30, false);
      __MA.step(2, 1 / 30, false);
      const toast = () => [...document.querySelectorAll('.toast')].map((t) => t.textContent).filter((t) => /Spielstand wird nicht gespeichert/.test(t)).length + __MA.ui.notices.filter((n) => /Spielstand wird nicht gespeichert/.test(n.text)).length;
      const r = { state: __MA.state, ecke: !!document.querySelector('.speicher-hinweis'), toast: toast() };
      // weiter, über den nächsten Zwischenstand (15 s), der wieder scheitert: kein zweiter Hinweis in diesem Stream
      let spaeter = 0;
      for (let s = 0; s < 20; s++) {
        __MA.step(1, 1 / 30, false);
        if (s >= 8) spaeter = Math.max(spaeter, toast());
      }
      __MA.step(1 / 30);
      r.spaeter = spaeter;
      return r;
    });
    gemessen.push(`Fahrt ${JSON.stringify(fahrt)}`);
    if (fahrt.state !== 'drive') befunde.push(`kein Stream in der Fahrt (${fahrt.state})`);
    if (fahrt.ecke) befunde.push('In der Fahrt steht die Zeile am Rand – über den Pedalen');
    if (fahrt.toast !== 1) befunde.push(`In der Fahrt ${fahrt.toast} Hinweise oben statt einem`);
    if (fahrt.spaeter) befunde.push('Der nächste gescheiterte Zwischenstand bringt im selben Stream noch einen Hinweis');
    // Das erste gezeichnete Bild auch ohne Bilddatei abholen. Sonst wartet noch der erste
    // Fingertipp in der Pause auf die Grafik der Fahrt, bei der Software-Grafik über 30 s.
    await page.screenshot({ path: bild ? bild + '-fahrt.png' : undefined, timeout: 120_000 });
    await page.evaluate(() => (__MA.frozen = false));
    const messen = async (was) => {
      for (const [w, h] of formate) {
        await page.setViewportSize({ width: w, height: h });
        await page.waitForTimeout(400);
        const m = await page.evaluate(zeileMessen, false);
        gemessen.push(`${was} ${w} × ${h}: ${m.menu}`);
        if (m.menu !== was) befunde.push(`${w} × ${h}: Menü ${m.menu} statt ${was}`);
        for (const p of m.probleme) befunde.push(`${was} ${w} × ${h}: ${p}`);
        if (bild) await page.screenshot({ path: `${bild}-${was}-${w}x${h}.png` });
        // das ⓘ antippen: die Erklärung im Menü; Esc schließt sie, das Menü bleibt, der Fokus geht zurück aufs ⓘ
        if (!(await page.$(`.screen-${was} .speicher-info`))) continue;
        await page.tap(`.screen-${was} .speicher-info`);
        await page.waitForTimeout(300);
        const e = await page.evaluate(zeileMessen, true);
        for (const p of e.probleme) befunde.push(`${was} ${w} × ${h}, Erklärung: ${p}`);
        if (bild) await page.screenshot({ path: `${bild}-${was}-${w}x${h}-info.png` });
        await page.keyboard.press('Escape');
        await page.waitForTimeout(200);
        const zu = await page.evaluate(() => ({ menu: __MA.menus.current, offen: !!document.querySelector('.speicher-erklaerung'), fokus: document.activeElement?.classList.contains('speicher-info') }));
        if (zu.menu !== was || zu.offen || !zu.fokus) befunde.push(`${was} ${w} × ${h}: Esc schließt die Erklärung nicht (${JSON.stringify(zu)})`);
        // (und danach steht die Zeile wieder frei im Bild)
        for (const p of (await page.evaluate(zeileMessen, false)).probleme) befunde.push(`${was} ${w} × ${h}, nach Esc: ${p}`);
      }
    };
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => __MA.menus.current === 'pause', null, { timeout: 30_000 });
    await messen('pause');
    // (die Karte aus der Pause: Dort steht die Zeile im Kopf über der Landkarte)
    await page.evaluate(() => __MA.menus.action('karte', null));
    await page.waitForFunction(() => __MA.menus.current === 'karte', null, { timeout: 30_000 });
    await messen('karte');
    await page.evaluate(() => __MA.menus.back());
    await page.waitForFunction(() => __MA.menus.current === 'pause', null, { timeout: 30_000 });
    // in Spielzeit bis zum Abspann (2,6 s 'ending'): Mit echten Bildern brauchte das auf dem Server (SwiftShader, Orbit
    // im Abspann) über 120 s, die Probe lief dort ab (PR 269, 19.12.2026)
    const ende = await page.evaluate(() => {
      const vor = { state: __MA.state, menu: __MA.menus.current };
      // ein Esc, das noch kein Bild abgeholt hat (eben schloss es die Erklärung hinter dem ⓘ): Auf dem Server kommt
      // zwischen Tipp und Klick oft kein Bild – das Esc öffnete dann nach „Stream beenden“ die Pause wieder, der
      // Abspann kam nie (PR 269). Hier immer so, nicht nur, wenn der Server langsam ist.
      __MA.input.pressed.add('pause');
      __MA.menus.h.action('quit');
      let n = 0;
      for (; n < 600 && __MA.menus.current !== 'over'; n++) __MA.step(1 / 30, 1 / 30, false);
      return { vor, n, state: __MA.state, menu: __MA.menus.current, over: __MA.game.over && __MA.game.over.reason };
    });
    gemessen.push(`Ende ${JSON.stringify(ende)}`);
    if (ende.menu !== 'over') throw new Error(`nach „Stream beenden“ und ${ende.n} Schritten kein Abspann: ${JSON.stringify(ende)}`);
    // Der Orbit im Abspann kostet mit Softwaregrafik mehr als die Frist für einen
    // Tipp. Nur während der beiden Messungen anhalten, auch bei Fehlern wieder lösen.
    await page.evaluate(() => (__MA.frozen = true));
    try {
      await messen('over');
    } finally {
      await page.evaluate(() => (__MA.frozen = false));
    }
    // (auch gleich nach dem Wechsel, ehe die Seite ein Bild zeichnet: so stand es auf dem Server, hochkant, R16-D2 – hier
    // wie dort)
    await page.setViewportSize({ width: formate[0][0], height: formate[0][1] });
    await page.waitForTimeout(400);
    const gleich = await page.evaluate(`(() => { __MA.menus.h.action('menu'); return (${zeileMessen})(false); })()`);
    gemessen.push(`title gleich nach dem Wechsel: ${gleich.menu}`);
    for (const p of gleich.probleme) befunde.push(`title gleich nach dem Wechsel: ${p}`);
    await page.waitForFunction(() => __MA.menus.current === 'title', null, { timeout: 60_000, polling: 250 }).catch(async (e) => {
      throw new Error(`Hauptmenü aus dem Abspann: ${e.message} ${JSON.stringify(await page.evaluate(() => ({ state: __MA.state, menu: __MA.menus.current })))}`);
    });
    await messen('title');
  } finally {
    await ctx.close();
  }
  return { befunde, gemessen };
}

// für sich: node tools/lib/speicherzeile.mjs [Bildpräfix]
if (import.meta.url === `file://${process.argv[1]}`) {
  const { chromium } = await import('playwright');
  const { join, dirname } = await import('node:path');
  const { fileURLToPath, pathToFileURL } = await import('node:url');
  const seite = pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'docs', 'index.html')).href + '?debug';
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const fehler = [];
  try {
    const r = await speicherVollTouch(browser, seite, { fehler, bild: process.argv[2] || null });
    for (const g of r.gemessen) console.log('  ' + g);
    for (const b of [...r.befunde, ...fehler]) console.log('✗ ' + b);
    if (!r.befunde.length && !fehler.length) console.log('✓ Speicher voll auf Touch: in der Fahrt ein Hinweis oben, in Pause, Karte, Abspann und Titel die Zeile mit ⓘ, frei');
    process.exitCode = r.befunde.length || fehler.length ? 1 : 0;
  } finally {
    await browser.close();
  }
}
