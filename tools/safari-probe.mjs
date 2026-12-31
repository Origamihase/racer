// Safari-Probe: lädt das gebaute Spiel in WebKit, der Technik von Safari (auf dem iPhone ist jeder Browser WebKit, auch
// Chrome), einmal am Rechner und einmal als iPhone, und bedient es wie ein Mensch. Fällt durch, wenn die Seite einen
// Fehler wirft oder etwas davon nicht klappt:
//   Titelbild mit WebGL 2 – „Losfahren“ anklicken bzw. antippen – der Wagen fährt – das Bild ist nicht leer –
//   Pause und Weiter (Esc am Rechner, ⏸ am Handy) – am Handy jeder Touch-Knopf – kein Fehlerkasten.
// Bis zur CI-Prüfung vom 08.12.2026 (Befund 2) lief keine Prüfung außerhalb von Chromium; dabei hat das Spiel eigenen
// Code für Safari (Vollbild mit webkit-Präfix, Autoplay-Sperre des iPhones, webkitAudioContext).
// WebKit unter Linux ist nicht genau Safari auf dem iPhone (andere Grafikschicht), fängt aber fehlende Funktionen und
// Skriptfehler. Firefox prüft sie nicht: Kopflos in der CI bekommt er keinen WebGL-Kontext.
//
//   npm run safari                  (braucht docs/game.js und WebKit: npm run build && npx playwright install webkit)
//   npm run safari -- iphone        nur einer der Läufe (rechner, iphone)
//   SAFARI_BILD=ordner npm run safari   legt je Lauf ein Bildschirmfoto ab
import { webkit, devices } from 'playwright';
import { spielserver } from './lib/spielserver.mjs';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const docs = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs');
const server = await spielserver(docs);
const seite = server.origin + '/index.html?debug';

const LAEUFE = {
  rechner: { viewport: { width: 1280, height: 720 } },
  iphone: { ...devices['iPhone 15'] },
};
const wahl = process.argv.slice(2).filter((n) => n in LAEUFE);
const bilder = process.env.SAFARI_BILD;
if (bilder) mkdirSync(bilder, { recursive: true });
// („ResizeObserver loop …“ meldet WebKit als Fehler, obwohl nichts kaputt ist; der Fehlerkasten übergeht ihn auch,
// src/ui/errorbox.js)
const HARMLOS = /ResizeObserver loop/;

const pruefe = (ok, was) => {
  if (!ok) throw new Error(was);
};
let durch = 0;
const browser = await webkit.launch();
for (const name of wahl.length ? wahl : Object.keys(LAEUFE)) {
  const handy = name === 'iphone';
  const fehler = [];
  const page = await (await browser.newContext(LAEUFE[name])).newPage();
  page.on('pageerror', (e) => HARMLOS.test(e.message) || fehler.push(`Seitenfehler: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && !HARMLOS.test(m.text()) && fehler.push(`Konsole: ${m.text()}`));
  page.on('crash', () => fehler.push('die Seite ist abgestürzt'));
  const wo = () => page.evaluate(() => ({ state: __MA.state, menu: __MA.menus.current, paused: __MA.menus.current === 'pause' }));
  // bis die Seite das nächste Bild gezeichnet hat: Die Fahrt nimmt ⏸, Esc und jeden Touch-Knopf erst im nächsten Bild an
  // (zwei, damit das Bild der Spielschleife sicher dabei ist). Auf dem Server zeichnet WebKit in Software oft keins
  // zwischen zwei Aktionen – eine feste Wartezeit sagt dort nichts (Audit 11, Runde 18)
  const bild = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  // (für die Meldung, wenn etwas hakt: was das Bild gerade zeigt und warum)
  const lage = () =>
    page
      .evaluate(() => {
        const t = document.querySelector('.touch');
        return {
          state: __MA.state,
          menu: __MA.menus.current,
          body: document.body.className,
          coarse: matchMedia('(pointer: coarse)').matches,
          touch: t ? getComputedStyle(t).display : 'fehlt',
          knoepfe: document.querySelectorAll('.t-small, .tc-pedal').length,
          vollbild: !!(document.fullscreenElement || document.webkitFullscreenElement),
          sichtbar: document.visibilityState,
        };
      })
      .catch((e) => String(e.message).split('\n')[0]);
  let schritt = '';
  let t0 = Date.now();
  const ok = (was) => {
    console.log(`  ✓ ${was} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    t0 = Date.now();
  };
  console.log(`WebKit, ${handy ? 'iPhone 15' : 'Rechner 1280 × 720'}:`);
  try {
    schritt = 'Laden bis zum Titelbild';
    // (nur bis die Seite steht: Auf „load“ wartete Playwright höchstens 30 s, in der CI zu kurz – Code-Audit 10, P3)
    await page.goto(seite, { waitUntil: 'commit', timeout: 90_000 });
    await page.waitForFunction(() => window.__MA && __MA.state === 'title', null, { timeout: 180_000, polling: 500 });
    const gl = await page.evaluate(() => {
      const c = __MA.renderer.getContext();
      return `${c.getParameter(c.VERSION)}, ${__MA.renderer.info.programs.length} Shader-Programme`;
    });
    pruefe(/WebGL 2/.test(gl), `kein WebGL 2: ${gl}`);
    ok(`Titelbild (${gl})`);

    schritt = '„Losfahren“';
    await page.evaluate(() => __MA.tips?.stop?.());
    // (wer gleich losfährt, wartet noch auf die letzten Programme der Grafikkarte, main/aufwaermen.js; der Klick selbst
    // gilt erst als fertig, wenn die Seite wieder antwortet)
    if (handy) await page.tap('.screen-title [data-action="start"]', { timeout: 180_000 });
    else await page.click('.screen-title [data-action="start"]', { timeout: 180_000 });
    await page.waitForFunction(() => ['charge', 'drive'].includes(__MA.state), null, { timeout: 180_000, polling: 250 });
    await page.evaluate(() => __MA.skipIntro());
    await page.waitForFunction(() => __MA.state === 'drive', null, { timeout: 120_000, polling: 250 });
    ok(`„Losfahren“ ${handy ? 'angetippt' : 'angeklickt'}, die Fahrt läuft`);

    schritt = 'Fahren';
    const km = await page.evaluate(() => __MA.game.odometer);
    // die Fahrt beginnt im Stand, Strom gibt nur der Spieler (Besitzer, 14.12.2026): die Taste für Strom halten
    await page.keyboard.down('ArrowUp');
    await page.waitForFunction((a) => __MA.game.odometer > a + 5, km, { timeout: 120_000, polling: 250 });
    await page.keyboard.up('ArrowUp');
    ok(`der Wagen fährt (${await page.evaluate(() => (__MA.game.player.speed * 3.6).toFixed(0))} km/h)`);

    schritt = 'Bild';
    // (wie die Browser-Probe: ein frisch gezeichnetes Bild verkleinert abtasten)
    const farben = await page.evaluate(() => {
      const k = document.createElement('canvas');
      k.width = 64;
      k.height = 36;
      const x = k.getContext('2d');
      __MA.step(1 / 30);
      x.drawImage(__MA.renderer.domElement, 0, 0, 64, 36);
      const d = x.getImageData(0, 0, 64, 36).data;
      const s = new Set();
      for (let i = 0; i < d.length; i += 4) s.add((d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4));
      return s.size;
    });
    pruefe(farben > 20, `Bild wirkt leer (${farben} Farbtöne)`);
    ok(`Bild hat ${farben} Farbtöne`);

    schritt = 'Pause und Weiter';
    // (am Anfang läuft vielleicht noch eine Szene, etwa das Ausparken; solange nimmt die Fahrt die Pause nicht an:
    // wie die Klick-Probe wiederholt drücken)
    // Öffnet der Knopf ein anderes Menü (am 08.12.2026 am Handy hochkant die Karte: Der Klick, den der Browser nach dem
    // Antippen nachschickt, traf „Karte“ im eben geöffneten Pausenmenü), ist das ein Fehler, kein Grund zu wiederholen.
    let versuche = 0;
    for (let i = 0; i < 30 && !(await wo()).paused; i++) {
      versuche++;
      if (handy) await page.tap('.t-pause').catch(() => {});
      else await page.keyboard.press('Escape');
      // (erst das Bild, das den Druck abholt: Ohne Bild in 2,4 s drückte die Probe noch einmal, und das schloss die Pause
      // wieder, die das späte Bild eben geöffnet hatte; danach etwas Zeit für eine Szene, die die Pause noch nicht annimmt)
      await bild();
      await page.waitForTimeout(400);
      const { menu } = await wo();
      pruefe(!menu || menu === 'pause', `${handy ? '⏸' : 'Esc'} öffnet „${menu}“ statt der Pause`);
    }
    pruefe((await wo()).paused, `${handy ? '⏸' : 'Esc'} öffnet die Pause nicht (${JSON.stringify(await wo())})`);
    if (handy) await page.tap('.screen-pause [data-action="resume"]');
    else await page.click('.screen-pause [data-action="resume"]');
    // (die Touch-Knöpfe kommen mit dem nächsten Bild zurück, body.playing; WebKit zeichnet hier in Software, ein Bild
    // braucht bis zu einer halben Sekunde)
    await page.waitForFunction(() => __MA.menus.current !== 'pause' && __MA.state === 'drive' && document.body.classList.contains('playing'), null, { timeout: 30_000, polling: 250 });
    ok(`Pause (${handy ? '⏸ angetippt' : 'Esc'}, ${versuche}. Versuch) und Weiter`);

    if (handy) {
      schritt = 'Touch-Knöpfe';
      const knoepfe = await page.$$eval('.t-small, .tc-pedal', (bs) =>
        bs.filter((b) => b.getClientRects().length).map((b) => {
          const r = b.getBoundingClientRect();
          return { k: b.className, x: r.x + r.width / 2, y: r.y + r.height / 2 };
        }),
      );
      pruefe(knoepfe.length >= 5, `nur ${knoepfe.length} Touch-Knöpfe sichtbar`);
      for (const t of knoepfe) {
        schritt = `Touch-Knopf ${t.k}`;
        // (der Knopf liegt oben, wo getippt wird: Kam das Bild mit der Pause von ⏸ erst nach dem nächsten Tipp, traf der
        // die Pause oder das Bild statt des Pedals)
        const oben = await page.evaluate(([x, y, k]) => {
          const e = document.elementFromPoint(x, y);
          const b = e && e.closest('.t-small, .tc-pedal');
          return b && k.split(' ').every((c) => b.classList.contains(c)) ? true : e ? `${e.tagName.toLowerCase()}.${e.className}` : 'nichts';
        }, [t.x, t.y, t.k]);
        pruefe(oben === true, `dort liegt ${oben} (${JSON.stringify(await wo())})`);
        await page.touchscreen.tap(t.x, t.y);
        await bild();
        if ((await wo()).paused) {
          await page.tap('.screen-pause [data-action="resume"]');
          // (die Touch-Knöpfe kommen mit dem nächsten Bild zurück, body.playing)
          await page.waitForFunction(() => __MA.menus.current === null && document.body.classList.contains('playing'), null, { timeout: 30_000, polling: 250 });
        }
      }
      ok(`${knoepfe.length} Touch-Knöpfe angetippt`);
    }

    if (handy) {
      schritt = 'Lange erste Chatnachricht';
      const chat = await page.evaluate(async () => {
        const { ui } = window.__MA;
        const alt = __MA.frozen;
        const stand = [...ui.chatList.childNodes];
        const neu = ui.chatNeu;
        const bild = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
        const meldungen = [];
        const melde = (e) => {
          if (/ResizeObserver loop/.test(e.message)) meldungen.push(e.message);
        };
        try {
          // Ein einzelner langer Beitrag im leeren Chat. Die normale Spielschleife darf ihn
          // hier nicht vor dem Größenbeobachter kürzen, sonst fehlt die Gegenprobe.
          __MA.frozen = true;
          ui.chatList.replaceChildren();
          await bild();
          window.addEventListener('error', melde);
          ui.chat({ name: 'Probe', text: 'Am Brunnen '.repeat(60) });
          await bild();
          const zeile = ui.chatList.lastElementChild;
          return { sichtbar: zeile.offsetHeight > 0 && zeile.classList.contains('cut') && !zeile.classList.contains('gone'), meldungen };
        } finally {
          window.removeEventListener('error', melde);
          ui.chatList.replaceChildren(...stand);
          ui.chatNeu = neu;
          ui.trimChat();
          __MA.frozen = alt;
        }
      });
      pruefe(chat.sichtbar && !chat.meldungen.length, 'Chat wurde nicht sauber gekürzt ' + JSON.stringify(chat));
      ok('lange erste Chatnachricht ohne Rückkopplung gekürzt');

      schritt = 'Navi, Untertitel und Wertung im kleinen Querformat';
      // Letzte Probe der Fahrt, weil sicht-check die Einblendungen und das Navi selbst setzt.
      await page.evaluate(() => { __MA.frozen = true; });
      await page.setViewportSize({ width: 568, height: 320 });
      await page.addScriptTag({ path: join(dirname(fileURLToPath(import.meta.url)), 'sicht-check.js') });
      const quer = await page.evaluate(() => window.__kleinesQuerformat());
      pruefe(!quer.length, quer.join(' · '));
      ok('Navi mit Spur-Balken, Studio und BrunnenTV in 568 × 320');
    }

    schritt = 'Fehler';
    await page.waitForTimeout(1000);
    if (await page.isVisible('.errbox')) pruefe(false, `Fehlerkasten sichtbar: ${await page.textContent('.errbox')}`);
    pruefe(!fehler.length, `${fehler.length} Fehler der Seite`);
    ok('kein Fehler, kein Fehlerkasten');
  } catch (e) {
    durch++;
    console.error(`  ✗ ${schritt}: ${String(e.message).split('\n')[0]}`);
    console.error(`  Lage: ${JSON.stringify(await lage())}`);
    if (fehler.length) console.error(`  Fehler in der Seite:\n    ${[...new Set(fehler)].slice(0, 20).join('\n    ')}`);
  }
  if (bilder) await page.screenshot({ path: join(bilder, `safari-${name}.png`) }).catch(() => {});
  await page.context().close();
}
await browser.close();
server.close();
console.log(durch ? `\nSafari-Probe: ${durch} Lauf/Läufe mit Fehler` : '\nSafari-Probe grün');
process.exit(durch ? 1 : 0);
