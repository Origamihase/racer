// Klick-Probe (Audit 5, Befund 1): bedient das gebaute Spiel wie ein Mensch – mit echten Klicks, Tasten und Tipps statt
// über die Abkürzungen von __MA – und fällt durch, sobald die Seite dabei einen Fehler wirft.
//
// Anlass (07.12.2026): PR #148 machte das Antippen der Titelkarte kaputt (ein Feld überdeckte die Methode pick), und alle
// Prüfungen blieben grün, weil keine je einen Knopf drückte oder die Karte antippte. Diese Probe findet neue Knöpfe von
// selbst: Sie drückt in jedem Menü jeden sichtbaren Knopf ([data-action]), schiebt jeden Regler, schaltet jeden Schalter,
// geht in jedes Untermenü und mit „Zurück“ wieder heraus. Am Stand vor der Korrektur (7dc142c) schlägt sie beim ersten
// Antippen der Karte an.
//
//   Titel        jedes Menü und Untermenü; die Karte an 30 Stellen antippen, ziehen, zoomen, Tasten
//   Geld         mit Guthaben im Shop jedes Teil kaufen; besuchte Orte auf der Karte wählen und dort den Stream starten
//   Fahrt        „Losfahren“ geklickt, jede belegte Taste gedrückt, Pause mit Esc, dort jedes Menü, „Weiter“
//   Abspann      „Stream beenden“ in der Pause, im Abspann jedes Menü, „Neu starten“, dann über die Pause zum Titel
//   Handy        Querformat mit Touch: „Losfahren“ angetippt, jeder Touch-Knopf angetippt
//
//   npm run klick        (braucht das gebaute Spiel: npm run build; Playwright mit Chromium)
//   npm run klick -- --docs ../alt/docs   ein anderes gebautes Spiel
//   KLICK_BILD=k.png     legt bei einem Fehler ein Bildschirmfoto ab
import { chromium } from 'playwright';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// --docs <Ordner>: ein anderes gebautes Spiel prüfen (etwa den Stand vor einer Korrektur, siehe tools/PRUEFEN.md)
const da = process.argv.indexOf('--docs');
const docs = da > 0 ? resolve(process.argv[da + 1]) : join(dirname(fileURLToPath(import.meta.url)), '..', 'docs');
const seite = pathToFileURL(join(docs, 'index.html')).href + '?debug';
// Knöpfe, die den Zustand des Spiels wechseln: nicht in der Suche, sondern einzeln im Ablauf unten geklickt
const ZUSTAND = new Set(['start', 'restart', 'resume', 'quit', 'menu']);
// Links nach draußen (GitHub) öffnen nichts im Spiel
const NICHT = new Set(['feedback']);
// „Zurück“ drückt die Suche selbst, wenn sie ein Untermenü verlässt
const ZURUECK = 'back';
// Fehler der Seite, die nichts mit dem Spiel zu tun haben: das Radio findet in der CI keinen Sender
const NETZ = /Failed to load resource|net::ERR_/;
const TASTEN = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyE', 'KeyH', 'KeyV', 'KeyM', 'KeyC', 'KeyL', 'KeyB', 'KeyK', 'KeyR', 'Enter'];

const fehler = [];
let schritt = '';
const gedrueckt = new Set(); // data-action, die mindestens einmal geklickt wurden
const menues = new Set(); // Menüs, in denen gesucht wurde
let klicks = 0;
const pruefe = (ok, was) => {
  if (!ok) throw new Error(was);
};

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let page;

async function oeffne(opts = { viewport: { width: 800, height: 500 } }) {
  if (page) await page.context().close();
  page = await (await browser.newContext(opts)).newPage();
  page.on('pageerror', (e) => fehler.push(`${schritt}: Seitenfehler ${e.message} ${(e.stack || '').split('\n')[1]?.trim() || ''}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !NETZ.test(m.text())) fehler.push(`${schritt}: Konsole ${m.text()}`);
  });
  page.on('dialog', (d) => d.dismiss());
  await page.goto(seite);
  await page.waitForFunction(() => window.__MA && __MA.state === 'title', null, { timeout: 180_000, polling: 250 });
  // die Tipps der ersten Minuten decken sonst Knöpfe zu; die Spielschleife steht (fahre)
  await page.evaluate(() => {
    __MA.tips?.stop?.();
    __MA.frozen = true;
  });
}

/** ein paar echte Bilder abwarten (Menüs, Karte und Abspann zeichnen in requestAnimationFrame) */
const ruhe = (ms = 150) => page.evaluate((ms) => new Promise((r) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(r)), ms)), ms);
const wo = () => page.evaluate(() => ({ menu: __MA.menus.current, tiefe: __MA.menus.stack.length, state: __MA.state }));
const szene = () => page.evaluate(() => ({ stopp: !!__MA.stop?.on, tv: !!__MA.tv?.on, over: !!__MA.game.over, running: __MA.game.running, aktiv: document.activeElement?.tagName + '.' + document.activeElement?.className }));
// Kennung eines Bedienelements: Aktion, Wert, Schlüssel, Aufschrift ohne Zahlen (Guthaben ändern sich)
const KENNUNG = `(e) => (e.dataset.action || e.tagName.toLowerCase() + ':' + (e.type || '')) + (e.dataset.value != null ? '=' + e.dataset.value : '') + (e.dataset.key ? '#' + e.dataset.key : '') + (e.dataset.id ? '@' + e.dataset.id : '') + '|' + (e.textContent || e.name || '').trim().replace(/[0-9.,]+/g, '#').slice(0, 40)`;
const ALLE = '.screens [data-action], .screens input, .screens select';
const knoepfe = () =>
  page.evaluate(
    ([K, ALLE]) => {
      const kennung = (0, eval)(K);
      const sichtbar = (e) => e.getClientRects().length > 0 && !e.closest('.hidden');
      const anzahl = {};
      return [...document.querySelectorAll(ALLE)]
        .filter((e) => sichtbar(e) && !e.disabled)
        .map((e) => {
          const k = kennung(e);
          anzahl[k] = (anzahl[k] || 0) + 1;
          return { k, n: anzahl[k] - 1, a: e.dataset.action || '', href: e.tagName === 'A' ? e.getAttribute('href') || '' : '' };
        });
    },
    [KENNUNG, ALLE],
  );

/** Ein Bedienelement echt bedienen: Knopf klicken, Regler ganz nach links, rechts und zurück, Auswahl weiterschalten. */
async function bediene(b) {
  const h = await page.evaluateHandle(
    ([K, ALLE, b]) => {
      const kennung = (0, eval)(K);
      const sichtbar = (e) => e.getClientRects().length > 0 && !e.closest('.hidden');
      return [...document.querySelectorAll(ALLE)].filter((e) => sichtbar(e) && !e.disabled && kennung(e) === b.k)[b.n] || null;
    },
    [KENNUNG, ALLE, b],
  );
  const e = h.asElement();
  if (!e) return false;
  const art = await e.evaluate((e) => (e.tagName === 'INPUT' ? e.type : e.tagName.toLowerCase()));
  if (art === 'range') {
    await e.focus();
    for (const k of ['Home', 'End', 'ArrowLeft', 'ArrowLeft']) await page.keyboard.press(k);
  } else if (art === 'select') {
    await e.evaluate((s) => {
      s.selectedIndex = (s.selectedIndex + 1) % s.options.length;
      s.dispatchEvent(new Event('change', { bubbles: true }));
    });
  } else {
    await e.click({ timeout: 60_000 });
    // Vollbild: gleich wieder verlassen (sonst nimmt der Browser Esc, und Esc pausiert nicht – mit Absicht so)
    if (b.a === 'vollbild') {
      await ruhe();
      await page.evaluate(() => (document.fullscreenElement ? document.exitFullscreen() : null)).catch(() => {});
    }
  }
  klicks++;
  if (b.a) gedrueckt.add(b.a);
  return true;
}

/** Auf der großen Karte: antippen, ziehen, zoomen, Tasten – wie ein Mensch, der sich umsieht. */
async function karteBedienen() {
  const c = await page.$('.screen-karte:not(.hidden) canvas');
  if (!c) return;
  const r = await c.boundingBox();
  for (let i = 0; i < 30; i++) {
    await page.mouse.click(r.x + (r.width * (((i * 37) % 97) + 1)) / 100, r.y + (r.height * (((i * 61) % 97) + 1)) / 100);
    if (i % 5 === 4) await ruhe(50);
  }
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await page.mouse.down();
  await page.mouse.move(r.x + r.width / 3, r.y + r.height / 3, { steps: 6 });
  await page.mouse.up();
  await page.mouse.wheel(0, -500);
  await ruhe();
  await page.mouse.wheel(0, 900);
  await page.mouse.dblclick(r.x + r.width / 2, r.y + r.height / 2);
  for (const k of ['ArrowLeft', 'ArrowUp', 'Equal', 'Minus']) await page.keyboard.press(k);
  await ruhe();
  klicks += 36;
}

/**
 * Tiefensuche durch die Menüs ab dem offenen: jedes Bedienelement einmal je Ansicht, Untermenüs hinein und mit
 * menus.back() wieder heraus. Knöpfe, die den Zustand wechseln (ZUSTAND), drückt der Ablauf selbst.
 */
const gesehen = new Set();
async function durchsuche(tiefe = 0) {
  const hier = await wo();
  if (!hier.menu) return;
  menues.add(hier.menu);
  if (hier.menu === 'karte') await karteBedienen();
  const liste = await knoepfe();
  const sig = hier.state + '|' + hier.menu + '|' + liste.map((b) => b.k).join(',');
  if (gesehen.has(sig) || tiefe > 4) return;
  gesehen.add(sig);
  for (const b of liste) {
    if (ZUSTAND.has(b.a) || NICHT.has(b.a) || b.a === ZURUECK || /^https?:/.test(b.href)) continue;
    schritt = `${hier.state}/${hier.menu}: ${b.k}`;
    if (!(await bediene(b))) continue;
    // ein Schritt mit Bild: was der Knopf an der Welt ändert (Qualität, Sicht, Facecam …), wird auch gezeichnet
    await fahre(1);
    await ruhe();
    const jetzt = await wo();
    if (jetzt.state !== hier.state) throw new Error(`${b.k} wechselte unerwartet den Zustand: ${hier.state} → ${jetzt.state}`);
    if (jetzt.menu !== hier.menu && jetzt.tiefe === hier.tiefe + 1) {
      await durchsuche(tiefe + 1);
      schritt = `${hier.state}/${hier.menu}: zurück aus ${jetzt.menu}`;
      // der echte Knopf „Zurück“ des Untermenüs, sonst (ein Menü ohne den Knopf) wie die Taste Esc
      const zk = await page.$(`.screen-${jetzt.menu}:not(.hidden) [data-action="back"]`);
      if (zk && (await zk.isVisible())) {
        await zk.click({ timeout: 60_000 });
        klicks++;
        gedrueckt.add('back');
      } else await page.evaluate(() => __MA.menus.back());
      await ruhe();
      const zurueck = await wo();
      pruefe(zurueck.menu === hier.menu, `„Zurück“ aus ${jetzt.menu} führt nach ${zurueck.menu} statt ${hier.menu}`);
    } else if (jetzt.menu !== hier.menu) {
      // ein Knopf ohne Untermenü, der das Menü schließt oder ersetzt: zurück an den Ausgangspunkt
      pruefe(!!hier.menu, `${b.k}: kein Menü mehr`);
      await page.evaluate((m) => __MA.menus.show(m, __MA.menus.data), hier.menu);
      await ruhe();
    }
  }
}

const klick = async (sel, was) => {
  schritt = was;
  await page.click(sel, { timeout: 60_000 });
  klicks++;
  const a = await page.$eval(sel, (e) => e.dataset.action || '').catch(() => '');
  if (a) gedrueckt.add(a);
  await ruhe();
};
const warteAuf = (fn, arg, was, timeout = 120_000) =>
  page.waitForFunction(fn, arg, { timeout, polling: 250 }).catch(async () => {
    throw new Error(`${was} (Zustand ${JSON.stringify(await wo())})`);
  });
/** eine Taste drücken, während das Spiel ein paar Bilder weiterläuft (die Fahrt liest Tasten im Takt der Bilder) */
const taste = async (k) => {
  await page.keyboard.down(k);
  await fahre();
  await page.keyboard.up(k);
  await fahre();
  await ruhe();
};
// Die Spielschleife steht (__MA.frozen): Software-Grafik zeichnet ein Bild in bis zu einer Sekunde, und jeder Klick
// wartete sonst darauf. Das Spiel läuft nur hier weiter – n Schritte, ein Bild am Ende.
const fahre = (n = 6) => page.evaluate((n) => __MA.step(n / 30), n);
/** Esc in der Fahrt öffnet die Pause */
async function pause(was) {
  schritt = was;
  await taste('Escape');
  // (L, B und K haben vielleicht eine Szene begonnen: Ladestopp, BrunnenTV, Kaugummiautomat. Solange sie läuft, nimmt
  // die Fahrt Esc nicht an; danach noch einmal drücken)
  for (let i = 0; i < 100 && (await wo()).menu !== 'pause'; i++) {
    await fahre(15);
    await taste('Escape');
  }
  pruefe((await wo()).menu === 'pause', `Esc öffnet die Pause nicht: ${JSON.stringify(await szene())}`);
}
/** die Startszene überspringen und schrittweise fahren, bis die Fahrt läuft */
async function bisFahrt(was) {
  await page.evaluate(() => __MA.skipIntro());
  for (let i = 0; i < 60 && (await wo()).state !== 'drive'; i++) await fahre(6);
  pruefe((await wo()).state === 'drive', `${was} (Zustand ${JSON.stringify(await wo())})`);
}

try {
  let t0 = Date.now();
  const zeit = (was) => {
    console.log(`✓ ${was} (${((Date.now() - t0) / 1000).toFixed(0)} s, ${klicks} Klicks bisher)`);
    t0 = Date.now();
  };

  // ---------- Titel ----------
  schritt = 'Laden';
  await oeffne();
  const ab = process.env.KLICK_AB || ''; // nur zum Entwickeln der Probe: 'fahrt' überspringt Titel und Geld
  if (!ab) await durchsuche();
  if (!ab) for (const m of ['shop', 'karte', 'album', 'controls', 'settings', 'about']) pruefe(menues.has(m), `Untermenü ${m} aus dem Titel nicht erreicht`);
  zeit('Titel: jedes Menü und Untermenü, Karte angetippt');

  // ---------- Geld und Startort ----------
  if (!ab) {
  schritt = 'Geld';
  await page.evaluate(() => (__MA.save.wallet = 1e7));
  await klick('.screen-title [data-action="shop"]', 'Titel: Shop');
  let gekauft = 0;
  for (let i = 0; i < 300; i++) {
    const b = await page.$('.screen-shop:not(.hidden) [data-action="buy"]:not([disabled])');
    if (!b) break;
    schritt = `Shop: Kauf ${await b.getAttribute('data-id')}`;
    await b.click();
    gekauft++;
    klicks++;
    gedrueckt.add('buy');
  }
  pruefe(gekauft >= 10, `im Shop nur ${gekauft} Teile kaufbar`);
  await durchsuche(); // der Shop mit allem gekauft
  await klick('.screen-shop:not(.hidden) [data-action="back"]', 'Shop: Zurück');
  await klick('.screen-title [data-action="karte"]', 'Titel: Karte');
  // Orte, die auf der Karte gerade zu sehen sind (pick: welcher Ort unter einem Bildpunkt liegt), gelten als besucht;
  // dann einen nach dem anderen wie ein Mensch antippen und „Nächsten Stream hier starten“ drücken. Nach einem neuen
  // Startort zeigt die Karte einen anderen Ausschnitt: die Lage der Orte dann neu suchen.
  const canvas = await (await page.$('.screen-karte:not(.hidden) canvas')).boundingBox();
  const sichtbar = () =>
    page.evaluate(([w, h]) => {
      const ms = __MA.menus.mapScreen;
      const r = ms.canvas.getBoundingClientRect();
      const gefunden = new Map();
      for (let y = 20; y < h - 20; y += 12)
        for (let x = 20; x < w - 20; x += 12) {
          // nur, wo die Karte oben liegt (nicht unter Überschrift, Knöpfen oder Ortskarte)
          if (document.elementFromPoint(r.left + x, r.top + y) !== ms.canvas) continue;
          const i = ms.pick(x, y);
          if (i >= 0 && !gefunden.has(i)) gefunden.set(i, { i, x, y, key: __MA.orte[i].key });
        }
      const liste = [...gefunden.values()];
      for (const t of liste) __MA.save.visits[t.key] = 1;
      return liste;
    }, [canvas.width, canvas.height]);
  const versucht = new Set();
  let starts = 0;
  let orte = await sichtbar();
  pruefe(orte.length >= 5, `nur ${orte.length} Orte auf der Karte zu finden`);
  for (let n = 0; n < 40 && starts < 4; n++) {
    const t = orte.find((o) => !versucht.has(o.i));
    if (!t) break;
    versucht.add(t.i);
    schritt = `Karte: ${t.key} antippen`;
    await page.mouse.click(canvas.x + t.x, canvas.y + t.y);
    klicks++;
    await ruhe(400); // (zwei Tipps kurz nacheinander an derselben Stelle zoomen)
    const knopf = await page.$('.mc-pick');
    if (knopf && (await knopf.isVisible())) {
      schritt = `Karte: Startort ${t.key}`;
      await knopf.click();
      klicks++;
      starts++;
      gedrueckt.add('startort');
      await ruhe(400);
    }
    // die Ortskarte wieder zu (Esc, wie ein Mensch; ohne offene Ortskarte schlösse Esc die ganze Karte), dann die Orte
    // neu suchen
    if (await page.evaluate(() => __MA.menus.mapScreen.sel >= 0)) await page.keyboard.press('Escape');
    await ruhe();
    pruefe((await wo()).menu === 'karte', `Karte nach ${t.key} nicht mehr offen`);
    orte = await sichtbar();
  }
  pruefe(starts >= 3, `nur ${starts}-mal bot einer von ${versucht.size} angetippten Orten „Nächsten Stream hier starten“`);
  await page.evaluate(() => __MA.menus.back());
  await ruhe();
  zeit(`Geld: ${gekauft} Teile gekauft, ${starts}-mal den Startort gewählt`);
  }

  // ---------- Fahrt ----------
  await klick('.screen-title [data-action="start"]', 'Titel: Losfahren');
  await warteAuf(() => ['charge', 'drive'].includes(__MA.state), null, '„Losfahren“ startet keine Fahrt');
  await bisFahrt('die Fahrt beginnt nicht');
  for (const k of TASTEN) {
    schritt = `Fahrt: Taste ${k}`;
    await page.keyboard.down(k);
    await fahre();
    await page.keyboard.up(k);
    await fahre();
    klicks++;
    if (process.env.KLICK_LOG) console.log(k, JSON.stringify(await wo()), JSON.stringify(await szene()));
  }
  // Taste C blendet den Chat aus, V wechselt die Sicht: zurück wie vorher
  await taste('KeyC');
  await taste('KeyV');
  await pause('Fahrt: Esc');
  await durchsuche();
  for (const m of ['karte', 'settings', 'controls']) pruefe(menues.has(m), `Untermenü ${m} aus der Pause nicht erreicht`);
  await klick('.screen-pause [data-action="resume"]', 'Pause: Weiter');
  pruefe((await wo()).menu === null, '„Weiter“ schließt die Pause nicht');
  await fahre(10);
  zeit('Fahrt: Losfahren geklickt, jede Taste, Pause mit jedem Menü, Weiter');

  // ---------- Abspann ----------
  schritt = 'Fahrt: P';
  await taste('KeyP');
  pruefe((await wo()).menu === 'pause', 'Taste P öffnet die Pause nicht');
  await klick('.screen-pause [data-action="quit"]', 'Pause: Stream beenden');
  for (let i = 0; i < 400 && (await wo()).menu !== 'over'; i++) await fahre(15);
  pruefe((await wo()).menu === 'over', 'nach „Stream beenden“ kein Abspann');
  await durchsuche();
  await klick('.screen-over [data-action="menu"]', 'Abspann: Hauptmenü');
  await warteAuf(() => __MA.state === 'title' && __MA.menus.current === 'title', null, '„Hauptmenü“ im Abspann führt nicht zum Titel');
  await klick('.screen-title [data-action="start"]', 'Titel: noch einmal Losfahren');
  await bisFahrt('die zweite Fahrt beginnt nicht');
  await pause('zweite Fahrt: Esc');
  await klick('.screen-pause [data-action="restart"]', 'Pause: Neustart');
  await bisFahrt('„Neustart“ in der Pause startet keine Fahrt');
  await pause('dritte Fahrt: Esc');
  await klick('.screen-pause [data-action="quit"]', 'Pause: Stream beenden');
  for (let i = 0; i < 400 && (await wo()).menu !== 'over'; i++) await fahre(15);
  await klick('.screen-over [data-action="restart"]', 'Abspann: Nochmal fahren');
  await bisFahrt('„Nochmal fahren“ im Abspann startet keine Fahrt');
  zeit('Abspann: jedes Menü, Hauptmenü, Neustart aus der Pause, Nochmal fahren');

  // ---------- Handy ----------
  schritt = 'Handy: Laden';
  await oeffne({ viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true });
  schritt = 'Handy: Losfahren';
  await page.tap('.screen-title [data-action="start"]');
  klicks++;
  await warteAuf(() => ['charge', 'drive'].includes(__MA.state), null, 'Antippen von „Losfahren“ startet keine Fahrt');
  await bisFahrt('die Fahrt beginnt nicht (Handy)');
  await fahre(10);
  const touch = await page.$$eval('.t-small, .tc-pedal', (bs) =>
    bs.filter((b) => b.getClientRects().length).map((b) => {
      const r = b.getBoundingClientRect();
      return { k: b.className, x: r.x + r.width / 2, y: r.y + r.height / 2 };
    }),
  );
  pruefe(touch.length >= 5, `nur ${touch.length} Touch-Knöpfe sichtbar`);
  for (const t of touch) {
    schritt = `Handy: ${t.k}`;
    await page.touchscreen.tap(t.x, t.y);
    klicks++;
    await fahre();
    if ((await wo()).menu === 'pause') await klick('.screen-pause [data-action="resume"]', 'Handy: Weiter');
  }
  zeit(`Handy: ${touch.length} Touch-Knöpfe angetippt`);

  // Hochkant, und der Finger bleibt wie bei einem Menschen ein paar Bilder auf ⏸ (bei page.tap öffnet die stehende
  // Spielschleife die Pause erst nach dem Loslassen). Am 08.12.2026 lag im Pausenmenü hochkant „Karte“ genau unter ⏸;
  // der Klick, den der Browser nach dem Loslassen nachschickt, traf sie, und jedes ⏸ öffnete die Karte (gefunden von
  // der Safari-Probe, CI-Prüfung Befund 2).
  schritt = 'Handy hochkant: ⏸ halten';
  await page.setViewportSize({ width: 393, height: 852 });
  await fahre();
  await ruhe();
  const pz = await page.$eval('.t-pause', (b) => {
    const r = b.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  const cdp = await page.context().newCDPSession(page);
  for (let i = 0; i < 20 && (await wo()).menu !== 'pause'; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pz] });
    await fahre(3);
    await ruhe();
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    klicks++;
    await ruhe();
    const { menu } = await wo();
    pruefe(!menu || menu === 'pause', `⏸ hochkant öffnet „${menu}“ statt der Pause`);
    if (!menu) await fahre(15);
  }
  pruefe((await wo()).menu === 'pause', '⏸ hochkant öffnet die Pause nicht');
  await klick('.screen-pause [data-action="resume"]', 'Handy hochkant: Weiter');
  zeit('Handy hochkant: ⏸ gehalten, Pause und Weiter');

  if (!ab) for (const a of ['start', 'restart', 'resume', 'quit', 'menu', 'buy', 'back', 'karte', 'shop', 'settings', 'startort']) pruefe(gedrueckt.has(a), `Knopf „${a}“ wurde nie gedrückt`);
  pruefe(!fehler.length, `${fehler.length} Fehler der Seite`);
  console.log(`\nKlick-Probe grün: ${klicks} Klicks, Tipps und Tasten in ${menues.size} Menüs, ${gedrueckt.size} verschiedene Knöpfe`);
} catch (e) {
  console.error(`✗ ${schritt}: ${e.message.split('\n')[0]}`);
  if (process.env.KLICK_BILD && page) await page.screenshot({ path: process.env.KLICK_BILD }).catch(() => {});
  process.exitCode = 1;
} finally {
  if (fehler.length) {
    console.error(`Fehler in der Seite (${fehler.length}):\n  ${[...new Set(fehler)].slice(0, 20).join('\n  ')}`);
    process.exitCode = 1;
  }
  await browser.close();
}
