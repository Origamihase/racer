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
//   Hörprobe     jedes Geräusch ist in seiner Lage über Motor, Wind und Regen zu hören (lib/hoerprobe.mjs)
//   Geld         mit Guthaben im Shop jedes Teil kaufen; besuchte Orte auf der Karte wählen und dort den Stream starten
//   Fahrt        „Losfahren“ geklickt, jede belegte Taste gedrückt, Pause mit Esc, dort jedes Menü, „Weiter“
//   Abspann      „Stream beenden“ in der Pause, im Abspann jedes Menü, „Neu starten“, dann über die Pause zum Titel
//   Handy        Querformat mit Touch: „Losfahren“ angetippt, jeder Touch-Knopf angetippt
//   Zustände     kurze Schritte zu Befunden, die nur das gebaute Spiel zeigt (Code-Audit 8, siehe zustaende unten)
//
//   npm run klick        (braucht das gebaute Spiel: npm run build; Playwright mit Chromium)
//   npm run klick -- --docs ../alt/docs   ein anderes gebautes Spiel
//   KLICK_BILD=k.png     legt bei einem Fehler ein Bildschirmfoto ab
//   KLICK_AB=zustand     nur die Zustände (zum Entwickeln und für den Stand vor einer Korrektur)
//   KLICK_AB=startzeit  die beiden Listen im Titel und auf dem Handy in der Pause
//   KLICK_AB=szenen      nur Navi-Ansage, Kaugummiautomat und Weihnachtsmarkt auf dem Handy (ebenso)
import { KAUF_TEXT } from '../src/game/marktkauf.js';
import { nodes, nodeTitle, places } from '../src/map/graph.js';
import { RAHMEN } from '../src/data.js';
import { chromium } from 'playwright';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { zeigtFehler } from './lib/konsole.mjs';
import { hoerProbe } from './lib/hoerprobe.mjs';

// --docs <Ordner>: ein anderes gebautes Spiel prüfen (etwa den Stand vor einer Korrektur, siehe tools/PRUEFEN.md)
const da = process.argv.indexOf('--docs');
const docs = da > 0 ? resolve(process.argv[da + 1]) : join(dirname(fileURLToPath(import.meta.url)), '..', 'docs');
const seite = pathToFileURL(join(docs, 'index.html')).href + '?debug';
// Knöpfe, die den Zustand des Spiels wechseln: nicht in der Suche, sondern einzeln im Ablauf unten geklickt
// („Stream beenden“ und „Neustart“ in der Pause fragen nach – quitnein, quitja, restartnein, restartja –, der Eigentümer,
// 19.12.2026: mitRueckfrage unten)
const ZUSTAND = new Set(['laden', 'start', 'restart', 'resume', 'quit', 'quitnein', 'quitja', 'restartnein', 'restartja', 'menu']);
// Links nach draußen (GitHub) öffnen nichts im Spiel
const NICHT = new Set(['feedback']);
// „Zurück“ drückt die Suche selbst, wenn sie ein Untermenü verlässt
const ZURUECK = 'back';
// Fehler der Seite, die nichts mit dem Spiel zu tun haben: das Radio findet in der CI keinen Sender
const NETZ = /Failed to load resource|net::ERR_/;
const TASTEN = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyE', 'KeyX', 'KeyH', 'KeyV', 'KeyM', 'KeyC', 'KeyL', 'KeyB', 'KeyK', 'KeyR', 'Enter'];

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
// der Grafik-Kontext ging schon einmal verloren (Schritt UT-1): three.js schreibt danach Meldungen ohne Wirkung
let kontextWeg = false;

async function oeffne(opts = { viewport: { width: 800, height: 500 } }, init = null) {
  if (page) await page.context().close();
  const kontext = await browser.newContext(opts);
  if (init) await kontext.addInitScript(init);
  page = await kontext.newPage();
  page.on('pageerror', (e) => fehler.push(`${schritt}: Seitenfehler ${e.message} ${(e.stack || '').split('\n')[1]?.trim() || ''}`));
  // (auch Warnungen der Grafik: WebGL und three.js melden ihre Fehler so – lib/konsole.mjs)
  page.on('console', (m) => {
    if (zeigtFehler(m, kontextWeg) && !NETZ.test(m.text())) fehler.push(`${schritt}: Konsole ${m.text()}`);
  });
  page.on('dialog', (d) => d.dismiss());
  // (nur bis die Seite steht: Auf „load“ wartete Playwright höchstens 30 s, in der CI zu kurz – Code-Audit 10, P3)
  await page.goto(seite, { waitUntil: 'commit', timeout: 90_000 });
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

// Jahreszeit und Startzeit teilen sich dieselbe Bedienung. Prüfen, dass der aktive Eintrag
// auch im kleinsten Querformat innerhalb beider Rollbereiche liegt und angetippt werden kann.
async function startzeitWahl(touch) {
  const aktiv = async (minuten) => {
    const sichtbar = await page.evaluate((minuten) => {
      const o = document.querySelector('#startzeiten [aria-selected="true"]');
      if (!o || o.dataset.value !== String(minuten)) return false;
      const r = o.getBoundingClientRect(), l = o.parentNode.getBoundingClientRect();
      return r.top >= Math.max(0, l.top) && r.bottom <= Math.min(innerHeight, l.bottom) &&
        o.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
    }, minuten);
    pruefe(sichtbar, 'Startzeit ' + minuten / 60 + ' Uhr nicht erreichbar');
  };
  const vorher = await page.evaluate(() => [__MA.game.startzeit, __MA.game.clock]);
  const waehle = async (minuten) => {
    const [wert, titel, start, uhr] = await page.evaluate(() =>
      [__MA.save.settings.startzeit, __MA.welt.towns.uhr, __MA.game.startzeit, __MA.game.clock]);
    pruefe(wert === minuten && !await page.isVisible('#startzeiten'), 'Startzeit nicht übernommen');
    if (touch) pruefe(start === vorher[0] && uhr === vorher[1], 'Zeitwahl versetzt die laufende Fahrt');
    else pruefe(titel === minuten, 'Titel behält die alte Uhrzeit');
  };
  // Getrennte Tippstellen. Nach dem Scrollen können beide Knopfmitten auf dasselbe Pixel
  // fallen – ein Doppeltipp dort wird vom Menü absichtlich nur einmal angenommen.
  const knopf = async (liste, x) => {
    const b = page.locator('[aria-controls="' + liste + '"]');
    const opts = { position: { x, y: 17 }, timeout: 60_000 };
    if (touch) await b.tap(opts);
    else await b.click(opts);
    klicks++;
    pruefe(await page.isVisible('#' + liste), liste + ' nicht geöffnet');
  };
  await knopf('jahreszeiten', 24);
  await knopf('startzeiten', 88);
  pruefe(!await page.isVisible('#jahreszeiten'), 'Beide Listen gleichzeitig offen');
  await aktiv(600);
  const versatz = await page.evaluate(() => {
    const o = document.querySelector('#startzeiten [aria-selected="true"]');
    const r = o.getBoundingClientRect(), l = o.parentNode.getBoundingClientRect();
    return Math.abs((r.top + r.bottom - l.top - l.bottom) / 2);
  });
  pruefe(versatz <= 1, '10 Uhr beim Öffnen um ' + versatz + ' Pixel aus der Mitte');
  await page.keyboard.press('End');
  await aktiv(1380);
  await page.keyboard.press('Enter');
  await waehle(1380);
  await knopf('startzeiten', 88);
  await page.keyboard.press('Home');
  await aktiv(0);
  const nullUhr = '#startzeiten [data-value="0"]';
  if (touch) await page.tap(nullUhr);
  else await page.click(nullUhr);
  klicks++;
  gedrueckt.add('listenwert');
  await waehle(0);
  await page.evaluate(() => {
    __MA.menus.pad(0, true, false);
    for (let i = 0; i < 10; i++) __MA.menus.pad(1, false, false);
  });
  await aktiv(600);
  await page.evaluate(() => __MA.menus.pad(0, true, false));
  await waehle(600);
}

async function startzeitHandy() {
  const vorher = page.viewportSize();
  for (const [width, height] of [[360, 560], [667, 325]]) {
    schritt = 'Startzeit in der Pause ' + width + ' × ' + height;
    await page.setViewportSize({ width, height });
    await ruhe();
    await startzeitWahl(true);
  }
  await page.setViewportSize(vorher);
  await ruhe();
}

// „Losfahren“ wartet, bis alle Programme der Grafikkarte da sind (main/aufwaermen.js), auf der Software-Grafik der CI bis
// zu 50 s; solange gilt auch der Klick für Playwright nicht als fertig
const LOS = 180_000;
const klick = async (sel, was) => {
  schritt = was;
  await page.click(sel, { timeout: LOS });
  klicks++;
  const a = await page.$eval(sel, (e) => e.dataset.action || '').catch(() => '');
  if (a) gedrueckt.add(a);
  await ruhe();
};
/**
 * „Stream beenden“ (was 'quit') und „Neustart“ ('restart') in der Pause fragen nach (menus.js frage): Der Klick zeigt
 * die Frage, der Stream läuft weiter; mit nein erst „Nein“ (zurück zur Knopfzeile) und noch einmal der Knopf. Dann das
 * Ja – nach CONFIRM_PAUSE, früher zählt der Klick nicht (confirmClick). wozu: für die Meldungen.
 */
const CONFIRM_PAUSE = 800; // wie src/ui/menus.js CONFIRM_PAUSE (die Probe lädt keine Module des Spiels)
async function mitRueckfrage(was, nein, wozu) {
  const knopf = (a) => `.screen-pause [data-action="${a}"]`;
  // (der Klick zeichnet die Knopfzeile neu: klick liest die Aktion danach nicht mehr am Knopf ab)
  gedrueckt.add(was);
  await klick(knopf(was), wozu);
  pruefe((await wo()).menu === 'pause' && !!(await page.$(knopf(was + 'ja'))), `${wozu}: fragt nicht nach`);
  if (nein) {
    gedrueckt.add(was + 'nein');
    await klick(knopf(was + 'nein'), `${wozu} – Nein`);
    pruefe((await wo()).menu === 'pause' && !!(await page.$(knopf(was))), `${wozu}: „Nein“ führt nicht zur Pause zurück`);
    await klick(knopf(was), wozu);
  }
  await page.waitForTimeout(CONFIRM_PAUSE + 100);
  gedrueckt.add(was + 'ja');
  await klick(knopf(was + 'ja'), `${wozu} – Ja`);
}
const warteAuf = (fn, arg, was, timeout = LOS) =>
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

/** die sichtbaren Touch-Knöpfe, nach ihrer Klasse: „t-horn t-pause“ */
const touchKnoepfe = () => page.evaluate(() => [...document.querySelectorAll('.touch button, .touch .tc-hint')].filter((b) => b.getClientRects().length).map((b) => b.className.match(/(?:t|tc)-(?!small|pedal)\w+/)[0]).sort().join(' '));

/**
 * Was am Kaugummiautomaten gerade nicht stimmt (Sätze, leer: alles gut; null: Die Tafel steht nicht da). Hier zählt, was man
 * nur im Browser sieht: Die Tafel liegt ganz im Bild, jeder Text passt hinein, die Scheibe ist groß genug zum Zielen, kein Feld
 * liegt auf ihr, und nichts deckt mehr als ein Drittel von Mini Adams Augen zu.
 */
const AUTOMAT_SCHAU = () => {
  const FELDER = '.hud-info, .chat, .navi-line, .top-row > *, .toast, .hint-card, .sub-bar, .touch button';
  const zuSehen = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const wo = (b) => `${Math.round(b.left)}/${Math.round(b.top)} bis ${Math.round(b.right)}/${Math.round(b.bottom)}`;
  window.__kpAutomat = () => {
    const tafel = document.querySelector('.kg-tafel:not(.hidden)');
    if (!tafel || !__MA.kaugummi.on) return null;
    // (gemessen in Ruhe: Hinweise fliegen in echter Zeit ein, das Spiel läuft hier schneller)
    for (const e of document.querySelectorAll('.toast, .sub-bar, .kg-tafel')) for (const a of e.getAnimations()) a.finish();
    const aus = [];
    const T = tafel.getBoundingClientRect();
    if (T.left < 0 || T.top < 0 || T.right > innerWidth || T.bottom > innerHeight) aus.push(`die Tafel ragt aus dem Bild (${wo(T)})`);
    const kasten = tafel.querySelector('.kg-text').getBoundingClientRect();
    for (const e of tafel.querySelectorAll('.kg-was, .kg-ziel, .kg-text > *, .kg-los > span')) {
      if (!zuSehen(e)) continue;
      const text = document.createRange();
      text.selectNodeContents(e);
      const b = text.getBoundingClientRect();
      const in_ = e.closest('.kg-text') ? kasten : e.closest('.kg-los')?.getBoundingClientRect() ?? T;
      if (b.left < in_.left - 1 || b.right > in_.right + 1 || b.top < in_.top - 1 || b.bottom > in_.bottom + 1) aus.push(`„${e.textContent}“ ist abgeschnitten`);
    }
    const fenster = tafel.querySelector('canvas').getBoundingClientRect();
    if (fenster.height < 18 || fenster.width < 230) aus.push('Das Fenster ist zu klein: ' + wo(fenster));
    if (tafel.classList.contains('angebot')) {
      for (const k of ['ja', 'nein']) {
        const b = tafel.querySelector('.kg-' + k);
        const a = b.getBoundingClientRect();
        const frei = b.contains(document.elementFromPoint(a.x + a.width / 2, a.y + a.height / 2));
        if (!frei || a.height < 44 || a.left < T.left || a.right > T.right || a.top < T.top || a.bottom > T.bottom || b.scrollWidth > b.clientWidth + 1) aus.push(k + ' nicht erreichbar oder abgeschnitten ' + wo(a));
      }
    }
    const felder = [...document.querySelectorAll(FELDER)].filter(zuSehen).map((e) => [e.className.split(' ')[0], e.getBoundingClientRect()]);
    for (const [k, b] of felder) if (b.left < T.right - 2 && b.right > T.left + 2 && b.top < T.bottom - 2 && b.bottom > T.top + 2) aus.push(`.${k} (${wo(b)}) liegt auf der Tafel (${wo(T)})`);
    // Mini Adams Augen
    const { adam } = __MA.kaugummi;
    const augen = adam.root.getObjectByName('eyes');
    augen.geometry.computeBoundingBox();
    const { min, max } = augen.geometry.boundingBox;
    adam.root.updateWorldMatrix(true, true);
    __MA.camera.updateMatrixWorld(true);
    const ecken = [min.x, max.x].flatMap((x) => [min.y, max.y].flatMap((y) => [min.z, max.z].map((z) => augen.localToWorld(__MA.camera.position.clone().set(x, y, z)).project(__MA.camera))));
    const x = ecken.map((q) => ((1 + q.x) / 2) * innerWidth);
    const y = ecken.map((q) => ((1 - q.y) / 2) * innerHeight);
    const [links, rechts, oben, unten] = [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)];
    for (const [k, b] of [...felder, ['kg-tafel', T]]) {
      if (b.left < rechts && b.right > links && Math.min(b.bottom, unten) - Math.max(b.top, oben) > (unten - oben) / 3) aus.push(`.${k} (${wo(b)}) liegt auf Mini Adams Augen (${Math.round(oben)} bis ${Math.round(unten)})`);
    }
    return aus;
  };
};

/**
 * Jedes Mitbringsel vom Weihnachtsmarkt auf jedem kleinen Handy, wenn die Kamera am nächsten ist: Mini Adams Satz dazu steht
 * darunter und deckt auch in der breiten Schrift der CI höchstens ein Viertel davon zu. (24.12.2026: Am Ende lag er bei 21
 * von 22 darauf, manche waren halb zugedeckt. Bis dahin sah die Probe nur eines an, welches, war Zufall, und nur, als die
 * Kamera noch weit weg war.) Der Wagen steht neben der Lücke und danach wieder so da.
 */
async function mitbringselAmHandy() {
  // wo es im Bild ist (Bildpunkte: links, oben, rechts, unten)
  await page.evaluate(() => {
    window.__kpDing = (ding = __MA.markt.ding) => {
      const { camera } = __MA;
      camera.updateMatrixWorld(true);
      ding.updateWorldMatrix(true, true);
      const r = { l: 1e9, o: 1e9, r: -1e9, u: -1e9 };
      ding.traverse((o) => {
        const p = o.geometry?.attributes.position;
        for (let i = 0; p && i < p.count; i++) {
          const v = camera.position.clone().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).project(camera);
          const [x, y] = [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight];
          r.l = Math.min(r.l, x);
          r.r = Math.max(r.r, x);
          r.o = Math.min(r.o, y);
          r.u = Math.max(r.u, y);
        }
      });
      return r;
    };
  });
  const schlecht = [];
  for (const [width, height] of [[667, 325], [844, 340], [360, 560], [375, 553]]) {
    await page.setViewportSize({ width, height });
    await ruhe();
    const zu = await page.evaluate(() => {
      const { game: g, markt } = __MA;
      const M = g.markt;
      const { angebot } = M;
      const sec = __MA.trip.section;
      const b = M.bucht(sec);
      g.money = 1000;
      const dinge = new Map(M.angebot(sec).map((e) => [e.t, e]));
      const aus = dinge.size < 20 ? [`nur ${dinge.size} Mitbringsel`] : [];
      for (const [t, e] of dinge) {
        M.angebot = () => [e];
        M.start({ sec, b });
        M.run.wahl.zeiger = 0;
        M.entscheide();
        __MA.step(0.1, 1 / 30, false);
        M.run.geparkt = true;
        M.phase('zeigen');
        M.run.satz.los(9);
        __MA.step(0.1, 1 / 30, false);
        markt.shotT -= 9;
        __MA.step(0.1, 1 / 30, false);
        const satz = document.querySelector('.sub-bar');
        for (const a of satz.getAnimations()) a.finish();
        const r = window.__kpDing();
        const teil = (r.u - satz.getBoundingClientRect().top) / (r.u - r.o);
        if (!satz.textContent.includes(M.run.szene.dazu) || r.u - r.o < 20) aus.push(`${t}: Satz oder Mitbringsel fehlt`);
        else if (teil > 1 / 4) aus.push(`${t} zu ${Math.round(teil * 100)} %`);
        M.cutShort();
        g.world.release();
        M.done = new WeakSet();
        __MA.step(0.1, 1 / 30, false);
      }
      M.angebot = angebot;
      return aus;
    });
    if (zu.length) schlecht.push(`${width} × ${height}: ${zu.join(', ')}`);
  }
  pruefe(!schlecht.length, `Handy: Am Weihnachtsmarkt deckt der Untertitel das Mitbringsel zu (${schlecht.join(' · ')})`);
  await fahre();
}

/**
 * Das Menü beim Mitleidskauf (ui/kauftafel.js, 26.12.2026) auf jedem kleinen Handy, mit den drei längsten Namen: Bild, Name,
 * Preis und Stimmen jeder Ware liegen ganz in ihrer Zeile, auch in der breiten Schrift der CI, nichts liegt auf dem Menü, und
 * ein Tipp auf eine Ware nimmt genau sie. Mini Adam steht dafür gleich am Tresen, der Wagen danach wieder neben der Lücke.
 */
async function menueAmHandy() {
  const schlecht = [];
  for (const [width, height] of [[667, 325], [844, 340], [320, 568], [360, 512], [360, 560], [375, 553], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await ruhe();
    const lage = await page.evaluate((satz) => {
      const g = __MA.game;
      const M = g.markt;
      const sec = __MA.trip.section;
      const { angebot } = M;
      const { rnd } = M.wahl;
      g.money = 208871.29; // Ein längerer Betrag schob „Guthaben“ unter den Chat.
      const lang = M.angebot(sec).sort((a, b) => (b.name ?? b.t).length - (a.name ?? a.t).length).slice(0, 3);
      M.angebot = () => lang;
      M.wahl.rnd = () => 0.1; // (drei Waren, nicht zwei, auch wenn dieselben schon davor dran waren)
      M.wahl.vorher = [];
      M.start({ sec, b: M.bucht(sec) });
      M.angebot = angebot;
      M.wahl.rnd = rnd;
      const w = M.run.wahl;
      Object.assign(w, { i: w.stimmen.length, fertig: true, ab: g.t });
      M.run.geparkt = true;
      M.phase('wahl');
      // Auch beim ersten Kauf mit dem Erklärsatz des Studios. Die Ware liegt über dem Menü im 3D-Bild.
      const zeile = innerHeight >= innerWidth && __MA.ui.studio(satz, 5);
      __MA.step(0.1, 1 / 30, false);
      const tafel = document.querySelector('.kauf-tafel');
      const R = (e) => e.getBoundingClientRect();
      const T = R(tafel);
      const aus = [];
      const navi = R(document.querySelector('.navi-line'));
      const kurz = innerHeight >= innerWidth && innerHeight <= 700;
      const info = R(document.querySelector('.hud-info'));
      const label = R(document.querySelector('.money-slot .stat-label'));
      if (!label.width || label.right > info.right + 1) aus.push('„Guthaben“ ragt aus dem Infofeld');
      if (kurz && innerWidth <= 480 && info.bottom > 175) aus.push('Das Infofeld ragt bis vor die Augen');
      if (kurz && navi.height) aus.push('Das Navi liegt vor dem Tresen');
      if (innerHeight > 700 && !navi.height) aus.push('Das Navi fehlt auf dem großen Handy');
      if (!T.width || T.left < 0 || T.top < 0 || T.right > innerWidth || T.bottom > innerHeight) aus.push(`das Menü ragt aus dem Bild (${[T.left, T.top, T.right, T.bottom].map(Math.round)})`);
      const zeilen = [...tafel.querySelectorAll('.kauf-ware')].filter((e) => !e.hidden);
      if (zeilen.length !== 3) aus.push(`${zeilen.length} Waren`);
      for (const z of zeilen) {
        const q = R(z);
        for (const e of z.children) {
          const k = R(e);
          if (k.top < q.top - 1 || k.bottom > q.bottom + 1 || k.right > q.right || e.scrollWidth > e.clientWidth + 1) aus.push(`${z.textContent}: ${e.className || e.tagName} ragt ${Math.max(q.top - k.top, k.bottom - q.bottom, k.right - q.right).toFixed(1)} Punkte aus der Zeile`);
        }
      }
      for (const e of document.querySelectorAll('.touch button, .notice > *, .chat, .sub-bar, .hud-info')) {
        const k = R(e);
        if (k.width && k.left < T.right - 1 && k.right > T.left + 1 && k.top < T.bottom - 1 && k.bottom > T.top + 1) aus.push(`${e.className} liegt auf dem Menü`);
      }
      if (innerHeight >= innerWidth) {
        const sub = document.querySelector('.sub-bar');
        for (const a of sub.getAnimations()) a.finish();
        const text = R(sub);
        if (!text.height || !sub.textContent.includes(satz)) aus.push('Erklärsatz fehlt');
        if (text.top < Math.max(info.bottom, navi.bottom, R(document.querySelector('.chat')).bottom) - 1) aus.push('Erklärsatz überlappt den oberen Rand');
        const ware = __MA.markt.auslage;
        if (ware.length !== zeilen.length) aus.push('Auslage fehlt');
        for (const { ding } of ware) {
          const bild = window.__kpDing(ding);
          if (!ding.visible || bild.u <= bild.o || text.bottom > bild.o) aus.push('Der Platz über der Auslage ist nicht frei');
        }
        zeile.t = 0;
      }
      const los = tafel.querySelector('.kg-los > span');
      if (!/^Noch \d+ s · Tippe/.test(los.textContent) || R(los).height > 1.6 * parseFloat(getComputedStyle(los).fontSize)) aus.push(`unten steht „${los.textContent}“, ${Math.round(R(los).height)} Punkte hoch`);
      const letzte = R(zeilen.at(-1));
      return { aus, x: letzte.left + letzte.width / 2, y: letzte.top + letzte.height / 2 };
    }, KAUF_TEXT.menue);
    await page.touchscreen.tap(lage.x, lage.y);
    klicks++;
    const genommen = await page.evaluate(() => {
      __MA.step(0.1, 1 / 30, false);
      const { game: g } = __MA;
      const R = g.markt.run;
      const da = [R?.phase, R?.what && R.what === R.wahl.auswahl[2]];
      g.markt.cutShort();
      g.world.release();
      g.markt.done = new WeakSet();
      __MA.step(0.1, 1 / 30, false);
      da.push(document.querySelector('.navi-line').offsetHeight);
      return da;
    });
    if (genommen[0] !== 'wahl' || !genommen[1]) lage.aus.push(`der Tipp auf die letzte Ware zählt nicht (${genommen})`);
    if (!genommen[2]) lage.aus.push('Nach der Auswahl fehlt das Navi');
    if (lage.aus.length) schlecht.push(`${width} × ${height}: ${lage.aus.join(', ')}`);
  }
  pruefe(!schlecht.length, `Handy: Menü beim Mitleidskauf: ${schlecht.join(' · ')}`);
  await fahre();
}

// Die Uhr der Seite läuft ab dem 12. Dezember 2026, mittags. Die Marktzeit stellt das Spiel vor jeder Fahrt nach dem Datum
// (main/fahrt.js): Mit der echten Uhr stünde vom 7. Januar bis Ende Oktober an der Parklücke in Frankfurt ein Laden mit
// vier Waren, und die Probe wäre an jedem dieser Tage rot (Code-Audit 11, R83-A66).
const IM_ADVENT = () => {
  const Echt = Date;
  const vor = Echt.UTC(2026, 11, 12, 12) - Echt.now();
  window.Date = class extends Echt {
    constructor(...a) {
      if (a.length) super(...a);
      else super(Echt.now() + vor);
    }
    static now() {
      return Echt.now() + vor;
    }
  };
};

/**
 * Die Navi-Ansage in der Drohnenansicht auf kleinen Handys: Kein Name bricht mitten im Wort um, und keiner ragt aus seinem
 * Kasten (style.css .navi-turn-text). Geprüft werden die 60 Knoten mit den längsten Wörtern. (Code-Audit 11, R84-A186,
 * 1.1.2027: Quer, in 640 × 360, blieben dem Namen neben Pfeil, Metern und Nummer 69 Bildpunkte, und von „Ausfahrt
 * Puttgarden“ stand das n allein in der dritten Reihe.)
 * Ebenso die Abrechnung einer Runde, der Hinweis, wer den Rahmen gekauft hat, und ein Untertitel mit langem Namen.
 * (Code-Audit 11, R84-A187, 1.1.2027: In 568 × 320 ragte „Schäden −1.200 € (16 Kratzer)“ 49 Bildpunkte aus dem Kasten,
 * in 640 × 360 noch 32, und im kleinen Fenster am Rechner brach „Pappkartonh|aufen“ im Wort)
 * Und die Zeile mit dem neuen Ziel. (Code-Audit 11, R84-A193, 1.1.2027: In 640 × 360 stand dort dreieinhalb Sekunden
 * lang nur „📍 Neues Ziel: … · 7.035 km“, ohne den Namen. R84-A199: Golden wie der Rahmen leuchtete der Name nie, seit
 * dem 19.11.2026 traf die Regel dafür kein Teil der Zeile mehr)
 */
async function naviAmHandy() {
  const wort = (t) => Math.max(...t.split(/[\s-]+/).map((w) => w.length));
  const namen = [...new Set(nodes.map(nodeTitle))].sort((a, b) => wort(b) - wort(a)).slice(0, 60);
  const orte = places.map((p) => p.name).sort((a, b) => b.length - a.length).filter((n, i) => i % 9 === 0);
  const vorher = page.viewportSize();
  const schlecht = [];
  await page.evaluate(() => {
    window.__kpFont = document.documentElement.style.getPropertyValue('--font');
    document.documentElement.style.setProperty('--font', '"DejaVu Sans", sans-serif'); // die breite Schrift der CI
    __MA.view = 'drone';
    __MA.step(0.5, 1 / 30, false);
    // Texte in box, die mitten im Wort umbrechen oder aus ihr herausragen
    window.__kpText = (box) => {
      const aus = [];
      const b = box.getBoundingClientRect();
      const r = document.createRange();
      const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
      for (let k = w.nextNode(); k; k = w.nextNode()) {
        const satz = k.data;
        let oben = null;
        let weit = 0;
        for (let i = 0; i < satz.length; i++) {
          r.setStart(k, i);
          r.setEnd(k, i + 1);
          const q = [...r.getClientRects()].at(-1);
          if (!q?.width) continue;
          weit = Math.max(weit, q.right - b.right, b.left - q.left, q.bottom - b.bottom);
          if (oben !== null && q.top > oben + 4 && /\p{L}\p{L}/u.test(satz.slice(i - 1, i + 1))) aus.push(`„${satz.slice(0, i)}|${satz.slice(i)}“`);
          oben = q.top;
        }
        if (weit > 1) aus.push(`„${satz}“ ragt ${Math.round(weit)} px heraus`);
      }
      return aus;
    };
  });
  for (const [width, height] of [[500, 320], [568, 320], [640, 360], [667, 325], [740, 360], [844, 390], [360, 560], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await ruhe();
    const eng = width === 500;
    const aus = eng ? [] : await page.evaluate(([namen, rahmen]) => {
      const { ui } = __MA;
      const aus = [];
      for (const head of namen) {
        ui.setTurn({ turn: 'exit', head, dist: 900, say: '900 m', no: 112, next: null, fork: 1 });
        ui.layout();
        if (!ui.turnText.getBoundingClientRect().width) aus.push(`„${head}“ fehlt`);
        aus.push(...window.__kpText(ui.turnEl));
      }
      ui.setTurn(null);
      while (ui.notice) ui.notice.drop();
      const teile = [['🧾 Runde 12', 'runde'], ['\u00a0· '], ['Einnahmen +12.345,67\u00a0€', 'plus'], [' '], ['Schäden −1.200\u00a0€ (16 Kratzer)', 'minus schaden'], [' '], ['Ladestrom −123,45\u00a0€ (61,3\u00a0kWh)', 'minus schaden']];
      const zeile = ui.toast('Runde', 'info', 'rechnung', teile);
      ui.layout();
      aus.push(...window.__kpText(ui.noticeEl.firstChild));
      zeile.drop();
      const satz = ui.studio('marmeladen_mats, vielen lieben Dank für die 75,00\u00a0€!');
      ui.showLine();
      ui.layout();
      aus.push(...window.__kpText(ui.subEl).filter((x) => x.includes('ragt')));
      satz.t = 0;
      ui.tickLines(0);
      rahmen.forEach((r, i) => {
        ui.rahmen(r, ['Kaffeekassenheld', 'Kommissar_Duftbaum', 'MarmeladenMarie', 'Lagerist_NRW'][i % 4]);
        aus.push(...window.__kpText(ui.rahmenEl.querySelector('.rahmen-caption')));
      });
      for (const alt of ui.rahmenList.splice(0)) alt.el.remove();
      return aus;
    }, [namen, RAHMEN]);
    aus.push(...await page.evaluate(([orte, eng]) => {
      const { ui } = __MA;
      const aus = [];
      // Im kleinsten Querformat bleiben neben der Entfernung nur 35 px für
      // den Ort, wenn gleichzeitig Ausfahrt und Wette zu sehen sind.
      let hinweis;
      if (eng) {
        while (ui.notice) ui.notice.drop();
        hinweis = ui.toast('🎲 Fahrrad_bw wettet 15 €: 3 Minuten ohne Kratzer und Rempler. Annehmen: Hupen (Leertaste)', 'info', 'wette');
        ui.setTurn({ turn: 'exit', head: 'Frankfurt am Main', dist: 900, say: '900 m', no: 112, next: null, fork: 1 });
      }
      // Ein neues Ziel in der Zeile oben: „Neues Ziel:“ steht nur da, wo daneben der ganze Name Platz hat
      const ziel = {};
      const navi = Object.create(__MA.game.navi, { shown: { value: ziel }, target: { value: ziel }, distance: { value: '7.035\u00a0km' }, gebotText: { value: '90\u00a0€' }, bidder: { value: 'Kaffeekassenheld' } });
      const spiel = Object.create(__MA.game, { navi: { value: navi } });
      for (const name of orte) {
        Object.assign(ziel, { name, goal: 'Brunnen, ' + name });
        ui.newsT = 3;
        ui.lastHud = 0;
        ui.update(0.001, spiel);
        const { textContent: text, scrollWidth, clientWidth } = ui.naviTarget;
        if (!clientWidth || !text.includes(name)) aus.push(`„${name}“ fehlt in „${text}“`);
        else if (scrollWidth > clientWidth + 1 && (eng ? text !== name : text.includes('Neues Ziel'))) aus.push(`„${text}“ bei ${clientWidth} px abgeschnitten`);
        if (eng && (!ui.naviKm.textContent.includes(navi.distance) || !ui.naviKm.clientWidth)) aus.push('Entfernung fehlt');
      }
      if (eng) {
        hinweis.drop();
        ui.setTurn(null);
        ui.fitStrips();
        if (!ui.naviTarget.textContent.startsWith('📍 ')) aus.push('Pin fehlt nach dem Hinweis');
      }
      if (getComputedStyle(ui.naviTarget).color !== 'rgb(255, 233, 173)') aus.push('der Name des neuen Ziels leuchtet nicht golden');
      ui.newsT = 0;
      return aus;
    }, [eng ? ['Meldorf (Dithmarschen)', 'Würzburg'] : orte, eng]));
    if (aus.length) schlecht.push(`${width} × ${height}: ${aus.length}-mal, etwa ${aus.slice(0, 3).join(', ')}`);
  }
  await page.setViewportSize(vorher);
  await page.evaluate(() => {
    document.documentElement.style.setProperty('--font', window.__kpFont);
    __MA.view = 'cockpit';
    __MA.step(0.5, 1 / 30, false);
  });
  pruefe(!schlecht.length, `Handy: Navi-Ansage in der Drohnenansicht, Abrechnung der Runde, gekaufter Rahmen, neues Ziel: ${schlecht.join(' · ')}`);
}

/**
 * Kaugummiautomat und Weihnachtsmarkt auf einem kleinen Handy, hochkant (Code-Audit 11 R64-A15, 23.12.2026): In der Szene
 * stehen nur die Touch-Knöpfe da, die dort etwas tun. Vorher lagen „Bremse“ und Megafon auf dem Mitbringsel, das Mini Adam
 * in die Kamera hält. Am Automaten tippt man auf Ja oder Nein, und die Tafel passt mit jeder Wette auf jedes
 * kleine Handy, ohne dass etwas auf Mini Adams Augen liegt (AUTOMAT_SCHAU; Fund von Codex zu #378, 23.12.2026: Dort lag die
 * Wette am Rand auf ihnen, auch wenn „So steuerst du“ noch stand). Lädt ihre Seite selbst; bis zu den Szenen läuft das
 * Spiel ohne Bild. Auf dieser Seite ist immer Advent (IM_ADVENT).
 */
async function szenenAmHandy() {
  schritt = 'Handy hochkant: Losfahren (Szenen)';
  const handy = { width: 375, height: 553 };
  await oeffne({ viewport: handy, hasTouch: true, isMobile: true }, IM_ADVENT);
  await page.evaluate(AUTOMAT_SCHAU);
  await page.tap('.screen-title [data-action="start"]', { timeout: LOS });
  klicks++;
  await bisFahrt('die Fahrt beginnt nicht (Handy hochkant)');

  schritt = 'Handy: Navi-Ansage';
  await naviAmHandy();

  schritt = 'Handy hochkant: Kaugummiautomat';
  const automat = await page.evaluate(() => {
    const g = __MA.game;
    g.endless = true;
    g.player.maxHits = 1e6;
    // Diese Seite spielt alle Fragen in vier Fenstergrößen am selben Ort. Bei
    // Sekunde 521 sperrte ein zufälliges Funkloch die letzten vier Neustarts.
    // Den nächsten Ausfall für die Bildprobe hinter die 68 Runden legen.
    g.T.funkloch = 3600;
    // (Kleingeld für die Ziehungen: im Minus bleibt der Automat zu)
    g.money = Math.max(g.money, 50);
    // (welche Wette drankommt, sagt die Probe: kg.probe ist ihre Nummer. Erst die vierte: Daneben zu tippen beendet sie nicht)
    const kg = g.kaugummi;
    const { wettenFor } = kg;
    kg.probe = 4;
    window.__kgFragen = wettenFor.call(kg, { defekt: -1 }).map((w) => w.nr);
    kg.wettenFor = (a) => {
      kg.last = null;
      return wettenFor.call(kg, a).filter((w) => w.nr === kg.probe);
    };
    Object.defineProperty(g.navi, 'stopping', { value: false, configurable: true });
    // bis zum Automaten in Borken: Er hat sieben Kammern, der echte Siebenfache in Dillich
    const ort = __MA.orte.findIndex((p) => p.name === 'Borken (Hessen)');
    const { visited } = __MA.trip;
    if (visited.includes(ort)) visited.splice(visited.indexOf(ort), 1);
    __MA.xxl.target('Borken (Hessen)');
    for (let k = 0; k < 40; k++) {
      const r = __MA.xxl.warpTo('kaugummi', 90, 400000);
      if (!r) return false;
      if (__MA.trip.cur.sections.some((c) => c.kind === 'stadt' && c.place === ort && c.s0 <= r.at && c.s1 >= r.at)) {
        __MA.xxl.standAt(r.at - 1.2);
        return true;
      }
      __MA.xxl.warp(400);
    }
    return false;
  });
  pruefe(automat, 'Handy: kein Weg zum Kaugummiautomaten in Borken (Hessen)');
  await fahre();
  pruefe(/t-aktion/.test(await touchKnoepfe()), `Handy: neben dem Automaten fehlt sein Knopf (${await touchKnoepfe()})`);
  // Beide Male wirklich dieselbe Stelle antippen. Auch ein unsichtbarer oder verdeckter Knopf fällt so auf.
  const taste = async (art) => {
    const ziel = await page.$eval(`.t-aktion.show[data-aktion="${art}"]`, (b) => {
      const r = b.getBoundingClientRect();
      const x = r.x + r.width / 2;
      const y = r.y + r.height / 2;
      return { x, y, frei: !b.disabled && b.contains(document.elementFromPoint(x, y)) };
    });
    pruefe(ziel.frei, `Handy: ${art} ist verdeckt oder gesperrt`);
    return ziel;
  };
  const kg = await taste('kaugummi');
  await page.touchscreen.tap(kg.x, kg.y);
  klicks++;
  // (so lange eine Szene läuft, in Schritten ohne Bild; gemerkt, welche Knöpfe in jeder Phase zu sehen waren)
  const inDerSzene = async (wer) => {
    const da = new Set();
    let phasen = 0;
    for (let i = 0; i < 80; i++) {
      await page.evaluate(() => __MA.step(0.5, 1 / 30, false));
      if (!(await page.evaluate((wer) => __MA[wer].on, wer))) {
        if (phasen) break;
        continue;
      }
      phasen++;
      da.add(await touchKnoepfe());
    }
    return { dauer: phasen / 2, da: [...da].join(' | ') };
  };
  // Nur eine der beiden Tasten gibt den Tipp ab. Danach kurbelt man auch auf der Tafel selbst schneller.
  const stand = () => page.evaluate(() => {
    const R = __MA.game.automat;
    return { phase: R?.phase, zuege: R?.letzte?.i || 0, tipp: R?.tipp };
  });
  for (let i = 0; i < 12 && (await stand()).phase !== 'angebot'; i++) await fahre(6);
  pruefe((await stand()).phase === 'angebot' && (await touchKnoepfe()) === 't-pause', `Handy: Am Kaugummiautomaten sieht man „${await touchKnoepfe()}“ statt nur der Pause (${JSON.stringify(await stand())})`);
  await page.touchscreen.tap(190, 210);
  await fahre(2);
  pruefe((await stand()).phase === 'angebot', 'Handy: Ein Tipp neben die Tafel beantwortet die Frage');
  // Mit Softwaregrafik wartet Playwright auch am Automaten teils länger als 30 s auf eine stabile Schaltfläche.
  await page.tap('.kg-ja', { timeout: LOS });
  klicks++;
  await fahre(2);
  pruefe((await stand()).tipp === 'ja', 'Handy: Ja kam nicht an');
  await fahre(19);
  const mitte = await page.$eval('.kg-tafel canvas', (c) => {
    const r = c.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  for (const [i, [x, y]] of [[mitte.x, mitte.y], [60, 230]].entries()) {
    // Wette 4 kurbelt schon nach 0,45 s erneut von selbst. Zwischen Landung und
    // der nächsten Münze liegt der kurze Zeitpunkt, an dem der Tipp beschleunigt.
    const vorher = (await stand()).zuege;
    await page.touchscreen.tap(x, y);
    klicks++;
    await fahre(1);
    pruefe((await stand()).zuege === vorher + 1, 'Handy: Tipp ' + (i + 1) + ' beschleunigt nicht');
    await fahre(11);
  }
  const kaugummi = await inDerSzene('kaugummi');
  pruefe(kaugummi.dauer > 3 && kaugummi.da === 't-pause', `Handy: am Kaugummiautomaten ${kaugummi.dauer} s lang „${kaugummi.da}“ statt nur der Pause`);
  const neu = () => page.evaluate(() => {
    const kg = __MA.game.kaugummi;
    kg.done = new WeakSet();
    kg.press();
    __MA.step(1.6, 1 / 30, false);
  });
  const raeumen = () => page.evaluate(() => {
    __MA.game.kaugummi.cutShort();
    __MA.game.world.release();
    __MA.step(0.1, 1 / 30, false);
  });
  for (const [eingabe, soll] of [['Handy', 'nein'], ['Maus', 'ja'], ['Maus', 'nein'], ['ArrowLeft', 'ja'], ['KeyD', 'nein']]) {
    const tastatur = eingabe !== 'Maus' && eingabe !== 'Handy';
    if (tastatur) await page.keyboard.down(eingabe);
    await neu();
    if (tastatur) {
      pruefe((await stand()).phase === 'angebot', 'Gehaltene Lenktaste zählt als Tipp');
      await page.keyboard.up(eingabe);
      await page.keyboard.press(eingabe);
    } else if (eingabe === 'Maus') await page.click('.kg-' + soll, { timeout: LOS });
    else await page.tap('.kg-' + soll, { timeout: LOS });
    klicks++;
    await page.evaluate(() => __MA.step(0.1, 1 / 30, false));
    pruefe((await stand()).tipp === soll, eingabe + ' Tipp fehlt: ' + soll);
    await raeumen();
  }
  // jede Wette auf jedem kleinen Handy, auch quer im Browser mit seiner Leiste: in der Erklärung, beim Ziehen und
  // wenn der Ausgang dasteht. (Am 23.12.2026 nahm die Probe je Format nur eine, und welche, hing am ersten Automaten auf dem
  // Weg: Zwei der sechs lagen in 667 × 325 mit der breiten Schrift der CI noch auf den Augen, und das fiel erst auf main auf.
  // Jetzt steht hier überall diese Schrift)
  await page.evaluate(() => document.documentElement.style.setProperty('--font', '"DejaVu Sans", sans-serif'));
  const schlecht = [];
  for (const [width, height] of [[375, 553], [360, 560], [667, 325], [844, 340]]) {
    await page.setViewportSize({ width, height });
    await ruhe();
    for (const nr of await page.evaluate(() => window.__kgFragen)) {
      const aus = await page.evaluate(async (nr) => {
        const g = __MA.game;
        const kg = g.kaugummi;
        g.money = 208871.29; // Das Guthaben braucht eine zweite Zeile, die Wette trotzdem Platz über den Augen.
        kg.done = new kg.done.constructor();
        kg.probe = nr;
        if (!kg.press()) return ['die Runde beginnt nicht'];
        const gesehen = { angebot: 0, ziehen: 0, fertig: 0 };
        const befunde = new Set();
        for (let i = 0; i < 60 && kg.run && kg.run.phase !== 'ein'; i++) {
          __MA.step(0.5, 1 / 30, false);
          const phase = kg.run?.phase;
          // Die Spielschleife steht. Beim Öffnen der Tafel ändert sich die Höhe des Infofelds.
          // Wie im Spiel den ResizeObserver vor dem Messen laufen lassen, sonst hat der Hinweis
          // die Position aus der Fahrt vor dem ersten Tipp.
          if (phase === 'angebot' && !gesehen.angebot) await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
          const schau = window.__kpAutomat();
          if (!schau || !(phase in gesehen)) continue;
          gesehen[phase]++;
          for (const x of schau) befunde.add(`${phase}: ${x}`);
          // Ein Hinweis mit drei Zeilen kam in #478 zufällig beim Ergebnis von Wette 2.
          // In jeder Hochkant-Runde auch diesen Platz prüfen, ohne die Warteschlange zu verändern.
          if (phase === 'fertig' && innerHeight > innerWidth) {
            const notice = __MA.ui.noticeEl;
            const vorher = Array.from(notice.childNodes);
            const hinweis = document.createElement('div');
            hinweis.className = 'toast toast-info';
            hinweis.append('Ein Passant fragt', document.createElement('br'), 'nach der Kameratechnik', document.createElement('br'), 'und bekommt Kaugummis.');
            notice.replaceChildren(hinweis);
            for (const x of window.__kpAutomat()) befunde.add(`Ergebnis mit drei Zeilen: ${x}`);
            notice.replaceChildren(...vorher);
          }
          // Sechs Bilder zum Lesen, dann jede Ziehung bis zum tatsächlichen Ergebnis.
          if (phase === 'angebot' && gesehen.angebot >= 6) kg.tippe('nein');
          else if (phase === 'ziehen') kg.press();
          else if (phase === 'fertig' && gesehen.fertig >= 4) break;
        }
        kg.cutShort();
        g.world.release();
        __MA.step(0.5, 1 / 30, false);
        if (Math.min(...Object.values(gesehen)) < 1) befunde.add(`nicht jeder Abschnitt war zu sehen (${JSON.stringify(gesehen)})`);
        return [...befunde];
      }, nr);
      if (aus.length) schlecht.push(`${width} × ${height}, Wette ${nr}: ${aus.join(', ')}`);
    }
  }
  pruefe(!schlecht.length, `Handy: Am Kaugummiautomaten passt nicht alles ins Bild (${schlecht.join(' · ')})`);
  await page.evaluate(() => document.documentElement.style.removeProperty('--font'));
  await page.setViewportSize(handy);

  schritt = 'Handy hochkant: Weihnachtsmarkt';
  const bucht = await page.evaluate(() => {
    const i = __MA.orte.findIndex((p) => p.name === 'Frankfurt am Main');
    const { visited } = __MA.trip;
    if (visited.includes(i)) visited.splice(visited.indexOf(i), 1);
    __MA.xxl.target('Frankfurt am Main');
    let r = __MA.xxl.warpTo('spot', 60, 400000);
    for (let k = 0; k < 20 && r && __MA.trip.section.place !== i; k++) {
      __MA.xxl.warp(2);
      r = __MA.xxl.warpTo('spot', 60, 400000);
    }
    const sec = __MA.trip.section;
    // (die Folge ist schon gelaufen: Am Navi-Ziel gibt es die Bucht erst danach)
    sec.spotDone = true;
    const b = __MA.game.markt.bucht(sec);
    if (!b) return null;
    __MA.xxl.auto = false;
    __MA.game.money = Math.max(__MA.game.money, 100);
    __MA.xxl.standAt((b.s0 + b.s1) / 2);
    __MA.step(0.7, 1 / 30, false);
    return { on: __MA.markt.on, taste: document.querySelector('.t-aktion.show')?.getAttribute('aria-label') };
  });
  pruefe(bucht && !bucht.on && bucht.taste === 'Einparken', `Handy: kein Einparken in Frankfurt (${JSON.stringify(bucht)})`);
  await mitbringselAmHandy();
  await menueAmHandy();
  // Die beiden Proben wechseln die Fenstergröße. Für den Vergleich mit der Taste
  // am Automaten wieder dasselbe Handy nehmen, unabhängig von der letzten Größe.
  await page.setViewportSize(handy);
  await ruhe();
  const park = await taste('einparken');
  pruefe(park.x === kg.x && park.y === kg.y, 'Handy: Die Aktionstaste springt beim Wechsel zum Weihnachtsmarkt');
  await page.touchscreen.tap(kg.x, kg.y);
  klicks++;
  await fahre(4);
  pruefe(await page.evaluate(() => __MA.markt.on), 'Handy: Einparken startet nicht');
  // Das Menü kommt erst, wenn Mini Adam am Tresen steht. Ein Tipp auf eine andere Ware, als der Chat will, und genau sie wird gekauft
  const ware = await page.evaluate(() => {
    const M = __MA.game.markt;
    const an = () => !document.querySelector('.kauf-tafel').classList.contains('hidden');
    let frueh = an();
    for (let k = 0; k < 250 && M.run && M.run.phase !== 'wahl'; k++) {
      __MA.step(0.1, 1 / 30, false);
      frueh ||= an() && M.run?.phase !== 'wahl';
    }
    const w = M.run?.wahl;
    if (!w) return null;
    for (let k = 0; k < 80 && !w.fertig; k++) __MA.step(0.1, 1 / 30, false);
    if (frueh || !an() || M.run.phase !== 'wahl') return null;
    const i = (w.favorit + 1) % w.auswahl.length;
    const q = document.querySelectorAll('.kauf-ware')[i].getBoundingClientRect();
    return { x: q.left + q.width / 2, y: q.top + q.height / 2, was: w.auswahl[i].t };
  });
  pruefe(ware, 'Handy: Beim Mitleidskauf steht am Tresen kein Menü da, oder es kommt schon vorher');
  await page.touchscreen.tap(ware.x, ware.y);
  klicks++;
  // bis er das Mitbringsel in die Kamera hält: Kein Knopf und kein Hinweis liegt darauf
  const ding = await page.evaluate(() => {
    const M = __MA.game.markt;
    for (let k = 0; k < 300 && M.run && M.run.phase !== 'zeigen'; k++) __MA.step(0.1, 1 / 30, false);
    for (let k = 0; k < 12 && M.run; k++) __MA.step(0.1, 1 / 30, false);
    if (M.run?.phase !== 'zeigen') return null;
    const r = window.__kpDing();
    const drauf = [...document.querySelectorAll('.touch button, .touch .tc-hint, .notice > *')].filter((e) => {
      const q = e.getBoundingClientRect();
      return q.width && q.left < r.r && q.right > r.l && q.top < r.u && q.bottom > r.o;
    });
    return { was: M.run.what.t, breit: Math.round(r.r - r.l), hoch: Math.round(r.u - r.o), drauf: drauf.map((e) => e.className) };
  });
  pruefe(ding && ding.breit > 20 && ding.hoch > 20, `Handy: am Weihnachtsmarkt ist kein Mitbringsel im Bild (${JSON.stringify(ding)})`);
  pruefe(ding.was === ware.was, `Handy: getippt auf „${ware.was}“, gekauft „${ding.was}“`);
  pruefe(!ding.drauf.length && (await touchKnoepfe()) === 't-pause', `Handy: am Weihnachtsmarkt liegen auf „${ding.was}“: ${ding.drauf.join(', ') || 'nichts'}; zu sehen sind die Knöpfe „${await touchKnoepfe()}“ statt nur der Pause`);
  const markt = await inDerSzene('markt');
  pruefe(markt.da === 't-pause' && !(await page.evaluate(() => __MA.markt.on)), `Handy: am Weihnachtsmarkt bis zum Ende „${markt.da}“, danach läuft die Szene noch`);
  await page.evaluate(() => __MA.step(1, 1 / 30, false));
  pruefe(/t-gas/.test(await touchKnoepfe()), `Handy: nach dem Weihnachtsmarkt fehlen die Knöpfe (${await touchKnoepfe()})`);
}

/**
 * Zustände (Code-Audit 8, 16.12.2026): je Befund ein kurzer Schritt in einer frischen Seite. Jeder läuft, auch wenn ein
 * früherer nicht hält; am Ende nennt die Probe jeden, der nicht hält.
 *   UT-2  Das Autoradio gehört zum Wagen: im Titel mit R eingeschaltet, läuft es nach „Losfahren“ weiter (Besitzer, 17.12.2026).
 *         Der Knopf „📻 Radio“ im Titel schaltet weiter und nennt den Sender, auch nach R (Besitzer, 24.12.2026).
 *   UT-6  Neustart aus der Pause in den ersten Sekunden einer Folge BrunnenTV: Das Album bekommt ihr Standbild.
 *   B4    (Code-Audit 11) Die Seite wird in den ersten Sekunden einer Folge verborgen, eingefroren oder verlassen (F5,
 *         Tab zu): Das Standbild ist gleich gespeichert (vorher stand die Folge danach für immer ohne Bild im Album).
 *   R2-V3 (Code-Audit 11, Runde 2) Scheitert dabei das Standbild (Fehler beim Zeichnen), schreibt die Seite ihren
 *         Zwischenstand trotzdem (vorher flog der Fehler aus pagehide, und der Stream seit dem letzten Zwischenstand war fort).
 *   UT-5  Das Gamepad wählt in den Einstellungen einen Regler (↓) und verstellt ihn (← → am Steuerkreuz und am Stick);
 *         seit Audit 11 R9-I1 als zweites Pad (auf Platz 0 ruht eines).
 *   UT-4  Ändert sich die Punktdichte (Zoom, anderer Bildschirm), zeichnet das Spiel so scharf wie frisch geladen.
 *   UT-1  Grafik-Kontext verloren in der Startszene: Die Fahrt beginnt angehalten, „Weiter“ wartet auf den Kontext.
 *   UT-7  Wirft der Mittelbildschirm, steht der Fehler im Fehlerkasten (einmal, danach gezählt).
 *   R35-D1 (Code-Audit 11) Mit Sprache aus lassen die Tasten C und M in der Fahrt die Sprachausgabe in Ruhe (Warteschlange,
 *         laufende Folge); nur der Schalter „Sprachausgabe“ leert sie.
 *   BR2   (Audit 9) Die Sprachausgabe und jedes <audio>-Element bekommen ihren ersten Aufruf in einer echten Geste
 *         (iPhone/iPad: sonst stumm) – mitgeschrieben über die ganzen Zustände (GESTE_SPION).
 */
// BR2 (Audit 9, 16.12.2026): speak() und play() mitschreiben, samt dem Ereignis, in dem sie kommen (window.event gibt es
// nur, während ein Ereignis zugestellt wird). Die Sprachausgabe bekommt deutsche Stimmen, damit das Spiel wirklich
// spricht (ohne Stimmen, wie in der CI, zählt es nur die Dauer); ein Satz dauert so lange, wie speech.js ihn schätzt.
const GESTE_SPION = () => {
  window.__geste = [];
  const ids = new WeakMap();
  let n = 0;
  const wo = () => (window.event ? (window.event.isTrusted ? '' : 'künstlich ') + window.event.type : null);
  const stimmen = [{ name: 'Anna', lang: 'de-DE' }, { name: 'Markus', lang: 'de-DE' }];
  const sprache = {
    speaking: false, paused: false, pending: false, onvoiceschanged: null,
    getVoices: () => stimmen,
    speak(u) {
      window.__geste.push({ ziel: 'Sprache', text: String(u.text).slice(0, 40), in: wo() });
      setTimeout(() => u.onend?.({}), Math.max(1200, (String(u.text).length / 14) * 1000));
    },
    cancel() {}, pause() {}, resume() {},
  };
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: sprache });
  window.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
  // (ein iPhone: Nur dort gibt das Spiel die Stimme in der Geste frei, speech.js nurNachGeste)
  const kann = CSS.supports;
  CSS.supports = (was, ...wert) => was === '-webkit-touch-callout' || kann.call(CSS, was, ...wert);
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    if (!ids.has(this)) ids.set(this, `<audio> ${++n}`);
    window.__geste.push({ ziel: ids.get(this), text: this.getAttribute('src') || '', in: wo() });
    return play.call(this);
  };
};
async function zustaende() {
  const offen = [];
  const befund = (ok, was) => {
    if (!ok) offen.push(was);
  };
  // ein Schritt ohne Bild (Gamepad, Kontextverlust: nur die Logik der Bilder)
  const tick = (n = 1) => page.evaluate((n) => __MA.step(n / 30, 1 / 30, false), n);
  schritt = 'Zustände: Laden';
  await oeffne(undefined, GESTE_SPION);

  // UT-2: Radio im Titel an, nach „Losfahren“ läuft es weiter (Besitzer, 17.12.2026: im neuen Stream nicht stoppen).
  // Unter „📻 Radio“ in der Liste steht der Sender, ob Taste R oder ein Klick auf den Knopf geschaltet hat (Besitzer,
  // 24.12.2026: ein Knopf fürs Radio im Hauptmenü)
  const titelSender = () => page.$eval('.screen-title .radio-stand', (z) => z.textContent);
  schritt = 'Zustände (UT-2): Taste R im Titel';
  await taste('KeyR');
  const titelRadio = await page.evaluate(() => document.querySelector('.notice')?.textContent || '');
  pruefe(/📻/.test(titelRadio) && !/Radio aus/.test(titelRadio), `Taste R schaltet das Radio im Titel nicht ein („${titelRadio}“)`);
  befund(/^JAM FM/.test(await titelSender()), `UT-2: Nach Taste R steht im Titel unter „Radio“ „${await titelSender()}“ statt JAM FM`);
  for (const sender of ['Bayern 1', 'Bananensaft Boost', 'Push Don’t Blush', 'aus', 'JAM FM']) {
    await klick('.screen-title [data-action="radio"]', `Zustände (UT-2): Klick auf „Radio“ im Titel, ${sender}`);
    befund((await titelSender()).startsWith(sender), `UT-2: Nach dem Klick steht im Titel unter „Radio“ „${await titelSender()}“ statt ${sender}`);
  }
  await klick('.screen-title [data-action="start"]', 'Zustände (UT-2): Losfahren');
  await bisFahrt('Zustände: die Fahrt beginnt nicht');
  await pause('Zustände (UT-2): Esc');
  const fahrtRadio = await page.$eval('.screen-pause .radio-btn', (b) => b.textContent);
  befund(fahrtRadio === '📻 JAM FM', `UT-2: Das Autoradio stoppt nach „Losfahren“ („${fahrtRadio}“, im Titel JAM FM eingeschaltet)`);
  await klick('.screen-pause [data-action="resume"]', 'Zustände (UT-2): Weiter');

  // UT-6: eine Folge BrunnenTV in Hanau (wie tools/szenen-probe.mjs), in ihren ersten Sekunden Pause und Neustart
  schritt = 'Zustände (UT-6): zur Folge in Hanau';
  const zuHanau = await page.evaluate(() => {
    __MA.game.endless = true;
    __MA.game.player.maxHits = 1e6;
    __MA.xxl.target('Hanau');
    window.__KP_ZIEL = __MA.trip.target;
    const r = __MA.xxl.warpTo('spot', 60, 40000);
    __MA.xxl.auto = true;
    return !!r;
  });
  pruefe(zuHanau, 'Der Brunnenplatz von Hanau liegt nicht auf dem Weg');
  // Bis zum Brunnen ruhen die Gebote, und gezeichnet wird nichts (Code-Audit 9, 17.12.2026: der Schritt war in der CI
  // mal rot, mal grün, auch in fremden Pull Requests):
  // - Die Probe setzt das Ziel nur für die Fahrt, das Navi des Spiels hat keins – ohne Ziel fällt kein Zuschlag, und
  //   die Gebote laufen weiter. Kam das erste 1 m vor dem Brunnen, setzte die Probe die Fahrt zwar zurück auf Hanau,
  //   der Wagen war aber schon vorbei und fuhr weiter: keine Folge in 90 s.
  // - Ein Bild je Sekunde Spielzeit staute sich in der Software-Grafik der CI (die Folge zeichnet viele Ansichten):
  //   Danach kam bis zu 23 s kein Bild, und der Klick auf „Neustart“ wartete darauf, bis 60 s um waren.
  // Ankunft und Beginn der Folge sind Logik; das Standbild des Albums zeichnet takeAlbumShot selbst.
  for (let i = 0; i < 90 && !(await page.evaluate(() => __MA.tv.on)); i++) {
    await page.evaluate(() => {
      __MA.xxl.auto = true;
      __MA.game.T.bid = Math.max(__MA.game.T.bid, 99);
      const T = __MA.trip;
      if (T.target >= 0 && T.target !== window.__KP_ZIEL && !T.visited.includes(window.__KP_ZIEL)) T.setTarget(window.__KP_ZIEL);
      __MA.step(1, 1 / 30, false);
    });
  }
  const folge = await page.evaluate(() => ({ on: __MA.tv.on, n: __MA.tv.game?.n ?? null, shot: __MA.album.shot?.n ?? null }));
  pruefe(folge.on && folge.n, 'In Hanau beginnt keine Folge BrunnenTV (90 s)');
  await taste('Escape');
  const inFolge = await page.evaluate(() => ({ menu: __MA.menus.current, t: __MA.tv.t, pic: __MA.tvLauf.picDone }));
  pruefe(inFolge.menu === 'pause' && inFolge.t < 8 && !inFolge.pic, `Pause in den ersten Sekunden der Folge: ${JSON.stringify(inFolge)}`);
  // B4 (Code-Audit 11, 19.12.2026): Die Seite endet jetzt – je Ereignis, mit dem sie das tun kann, ist das Standbild
  // danach gespeichert, ohne dass die Seite weiterläuft (nachgestellte Ereignisse: pagehide ohne persisted schreibt nur
  // den Zwischenstand, die Seite bleibt)
  for (const [art, ziel] of [['pagehide', 'window'], ['freeze', 'document']]) {
    const weg = await page.evaluate(([art, ziel]) => {
      localStorage.removeItem('mini-adam-tesla-navi-v1-bilder');
      (ziel === 'window' ? window : document).dispatchEvent(new Event(art));
      window.__KP_WEG = __MA.album.shot;
      return { shot: __MA.album.shot?.n ?? null, stored: __MA.album.shot?.stored ?? null, pics: __MA.album.pics };
    }, [art, ziel]);
    befund(weg.shot === folge.n && weg.stored === true && weg.pics === 1, `B4: ${art} in Folge ${folge.n} (bei ${inFolge.t} s): kein Standbild gespeichert (${JSON.stringify(weg)})`);
  }
  // R2-V3 (Code-Audit 11, Runde 2): Scheitert das Standbild (ein Fehler beim Zeichnen, den die Bildschleife sonst in den
  // Fehlerkasten legt), schreibt die Seite beim Verbergen, Einfrieren und Verlassen trotzdem ihren Zwischenstand
  const vorV3 = fehler.length;
  for (const [art, ziel] of [['pagehide', 'window'], ['freeze', 'document'], ['visibilitychange', 'document']]) {
    const zw = await page.evaluate(([art, ziel]) => {
      const at = () => JSON.parse(localStorage.getItem('mini-adam-tesla-navi-v1') || '{}').pending?.at ?? null;
      const vor = at();
      const r = __MA.renderer;
      const echt = r.render;
      r.render = () => {
        throw new Error('Klick-Probe: Zeichenfehler');
      };
      // (verborgen: document.hidden kurz wahr, danach wieder sichtbar gemeldet – Ton und Radio laufen weiter)
      if (art === 'visibilitychange') Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      const start = Date.now();
      while (Date.now() === start);
      let wurf = null;
      try {
        (ziel === 'window' ? window : document).dispatchEvent(new Event(art));
      } catch (e) {
        wurf = String(e);
      }
      r.render = echt;
      const nach = at();
      if (art === 'visibilitychange') {
        delete document.hidden;
        document.dispatchEvent(new Event('visibilitychange'));
      }
      return { vor, nach, wurf, pic: __MA.tvLauf.picDone, on: __MA.tv.on };
    }, [art, ziel]);
    befund(zw.on && !zw.pic && zw.nach !== null && zw.nach !== zw.vor, `R2-V3: ${art} in Folge ${folge.n}, Standbild scheitert: kein neuer Zwischenstand (${JSON.stringify(zw)})`);
  }
  // (der gewollte Fehler steht im Fehlerkasten – „Standbild“ – und einmal in der Konsole; danach den Kasten ausblenden,
  // er läge sonst über den Knöpfen der nächsten Schritte)
  const kastenV3 = await page.evaluate(() => [...document.querySelectorAll('.errbox-row')].map((r) => r.textContent).join(' | '));
  const gewolltV3 = fehler.splice(vorV3).filter((f) => {
    if (/Klick-Probe: Zeichenfehler/.test(f)) return true;
    fehler.push(f);
    return false;
  });
  befund(/Standbild: Klick-Probe: Zeichenfehler/.test(kastenV3) && gewolltV3.length === 1, `R2-V3: Das gescheiterte Standbild steht nicht im Fehlerkasten (Kasten „${kastenV3}“, ${gewolltV3.length}× in der Konsole)`);
  await page.evaluate(() => document.querySelector('.errbox-close')?.click());
  await mitRueckfrage('restart', false, 'Zustände (UT-6): Neustart in der Folge');
  // (ein eigenes Standbild des Neustarts, nicht das von eben)
  const nachNeustart = await page.evaluate(() => (__MA.album.shot && __MA.album.shot !== window.__KP_WEG ? __MA.album.shot.n : null));
  befund(nachNeustart === folge.n, `UT-6: Neustart in Folge ${folge.n} (bei ${inFolge.t} s): Das Album bekommt kein Standbild (zuletzt Folge ${nachNeustart})`);
  await bisFahrt('Zustände: Nach dem Neustart in der Folge beginnt keine Fahrt');

  // UT-5: Gamepad in den Einstellungen der Pause
  schritt = 'Zustände (UT-5): Gamepad';
  await page.evaluate(() => {
    // (das Pad steckt auf Platz 1, auf Platz 0 ruht ein zweites: Die Menüs hören auf jedes Pad wie die Fahrt –
    // Audit 11 R9-I1, vorher nur auf das erste)
    const pad = (index) => ({ id: 'Klick-Probe ' + index, index, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) });
    window.__KP_PAD = pad(1);
    const ruht = pad(0);
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [ruht, window.__KP_PAD] });
  });
  // drücken und loslassen: Knopf i, oder der linke Stick (Achse 0) bis x
  const pad = async (i, x = 0) => {
    await page.evaluate(([i, x]) => (i >= 0 ? (window.__KP_PAD.buttons[i].pressed = true) : (window.__KP_PAD.axes[0] = x)), [i, x]);
    await tick();
    await page.evaluate(() => {
      for (const b of window.__KP_PAD.buttons) b.pressed = false;
      window.__KP_PAD.axes[0] = 0;
    });
    await tick();
  };
  await pause('Zustände (UT-5): Esc');
  await klick('.screen-pause [data-action="settings"]', 'Zustände (UT-5): Einstellungen');
  const regler = () => page.evaluate(() => {
    const e = document.activeElement;
    return e && e.type === 'range' ? { v: parseFloat(e.value), step: parseFloat(e.step), max: parseFloat(e.max), set: JSON.stringify(__MA.save.settings) } : null;
  });
  for (let i = 0; i < 60 && !(await regler()); i++) await pad(13);
  const r0 = await regler();
  befund(!!r0, 'UT-5: Mit dem Gamepad (↓) ist in den Einstellungen kein Regler zu wählen');
  if (r0) {
    const d = r0.v < r0.max ? 1 : -1;
    const hin = d > 0 ? 15 : 14;
    const her = d > 0 ? 14 : 15;
    const nah = (a, b) => Math.abs(a - b) < 1e-6;
    await pad(hin);
    const r1 = await regler();
    await pad(her);
    const r2 = await regler();
    await pad(-1, 0.9 * d);
    const r3 = await regler();
    await pad(-1, -0.9 * d);
    const r4 = await regler();
    const werte = [r0, r1, r2, r3, r4].map((r) => r && r.v).join(' → ');
    befund(r1 && nah(r1.v, r0.v + d * r0.step) && r1.set !== r0.set && r2 && nah(r2.v, r0.v) && r2.set === r0.set, `UT-5: Steuerkreuz ← → verstellt den Regler nicht (oder nicht die Einstellung): ${werte}`);
    befund(r3 && nah(r3.v, r0.v + d * r0.step) && r4 && nah(r4.v, r0.v), `UT-5: Der linke Stick verstellt den Regler nicht: ${werte}`);
  }
  await page.evaluate(() => __MA.menus.back());
  await ruhe();
  await klick('.screen-pause [data-action="resume"]', 'Zustände (UT-5): Weiter');
  await page.evaluate(() => Reflect.deleteProperty(navigator, 'getGamepads'));

  // UT-4: Punktdichte 1 → 2 → 1 (wie Strg + oder das Fenster auf einem anderen Bildschirm)
  schritt = 'Zustände (UT-4): Punktdichte';
  const scharf = () => page.evaluate(() => ({ dpr: devicePixelRatio, pr: __MA.renderer.getPixelRatio(), w: __MA.renderer.domElement.width }));
  const cdp = await page.context().newCDPSession(page);
  const vp = page.viewportSize();
  const d1 = await scharf();
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: vp.width, height: vp.height, deviceScaleFactor: 2 * d1.dpr, mobile: false });
  await ruhe();
  await fahre(1);
  const d2 = await scharf();
  await cdp.send('Emulation.clearDeviceMetricsOverride');
  await ruhe();
  await fahre(1);
  const d3 = await scharf();
  befund(d2.dpr === 2 * d1.dpr && d2.pr > d1.pr && d2.w === Math.round(vp.width * d2.pr) && d3.pr === d1.pr, `UT-4: Die Schärfe folgt der Punktdichte nicht: ${[d1, d2, d3].map((d) => `Punktdichte ${d.dpr} → Schärfe ${d.pr}`).join(', ')}`);

  // UT-1: Neustart, in der Startszene geht der Grafik-Kontext verloren
  schritt = 'Zustände (UT-1): Kontextverlust in der Startszene';
  await pause('Zustände (UT-1): Esc');
  await mitRueckfrage('restart', false, 'Zustände (UT-1): Neustart');
  pruefe((await wo()).state === 'charge', `Nach dem Neustart keine Startszene (${JSON.stringify(await wo())})`);
  kontextWeg = true;
  await page.evaluate(() => {
    window.__KP_GL = __MA.renderer.getContext().getExtension('WEBGL_lose_context');
    window.__KP_GL.loseContext();
  });
  await ruhe();
  await page.evaluate(() => __MA.skipIntro());
  for (let i = 0; i < 60 && (await wo()).state !== 'drive'; i++) await tick(6);
  const verloren = await wo();
  befund(verloren.state === 'drive' && verloren.menu === 'pause', `UT-1: Ohne Grafik-Kontext beginnt die Fahrt nach der Startszene ohne Pause (${JSON.stringify(verloren)})`);
  if (verloren.menu === 'pause') {
    await klick('.screen-pause [data-action="resume"]', 'Zustände (UT-1): Weiter ohne Kontext');
    befund((await wo()).menu === 'pause', 'UT-1: „Weiter“ gibt die Fahrt frei, solange der Grafik-Kontext fehlt');
  }
  await page.evaluate(() => window.__KP_GL.restoreContext());
  await ruhe(500);
  await fahre(1);
  if ((await wo()).menu === 'pause') await klick('.screen-pause [data-action="resume"]', 'Zustände (UT-1): Weiter mit Kontext');
  befund((await wo()).menu === null, `UT-1: Mit dem neuen Kontext geht es nicht weiter (${JSON.stringify(await wo())})`);
  await fahre(6);

  // UT-7: Der Mittelbildschirm wirft (zuletzt: Der Fehlerkasten bleibt danach stehen)
  schritt = 'Zustände (UT-7): Mittelbildschirm wirft';
  const vorher = fehler.length;
  await page.evaluate(() => {
    __MA.game.screenState = () => {
      throw new Error('Klick-Probe: Mittelbildschirm wirft');
    };
  });
  await fahre(6);
  await page.evaluate(() => Reflect.deleteProperty(__MA.game, 'screenState'));
  const kasten = await page.evaluate(() => [...document.querySelectorAll('.errbox-row')].map((r) => r.textContent).join(' | '));
  // (der gewollte Fehler ist keiner der Seite: Er steht genau einmal in der Konsole, danach zählt der Kasten)
  const gewollt = fehler.splice(vorher).filter((f) => {
    if (/Klick-Probe: Mittelbildschirm wirft/.test(f)) return true;
    fehler.push(f);
    return false;
  });
  befund(/Bildschirm: Klick-Probe: Mittelbildschirm wirft ×\d+/.test(kasten) && gewollt.length === 1, `UT-7: Ein Fehler des Mittelbildschirms steht nicht im Fehlerkasten (Kasten „${kasten}“, ${gewollt.length}× in der Konsole)`);
  await fahre(6);

  // R35-D1 (Code-Audit 11): Sprache aus (über den Schalter der Einstellungen), dann in der Fahrt C (Chat) und M (Ton) –
  // je zweimal, danach steht alles wie vorher. Eine Folge läuft (speech.episode), dahinter wartet die Navi-Durchsage: Die
  // Warteschlange bleibt, wie sie ist (ohne Stimme läuft sie mit Untertiteln weiter); nur der Schalter „Sprachausgabe“
  // selbst leert sie
  schritt = 'Zustände (R35-D1): Sprache aus, Tasten C und M';
  const sprechdauer = await page.evaluate(() => {
    __MA.menus.h.setting('speech', false);
    const sp = __MA.game.speech;
    window.__kpWeg = [];
    sp.episode(true);
    // Ohne Stimme endet der Satz nach der Wanduhr (Speech.arm). Die acht Bilder der vier Tasten brauchten auf
    // langsamer Software-Grafik länger als die 83 s der 20 Wiederholungen. Der Prüfsatz soll den ganzen Job
    // überdauern (ci.yml, Klick-Probe: 30 Minuten). Seine wirkliche Dauer prüft die Probe gleich mit.
    const dauer = sp.say('Willkommen bei BrunnenTV! Heute am schönsten Brunnen der Stadt. '.repeat(480), 'adam', { episode: true });
    window.__kpSatz = sp.current ?? sp.queue.find((q) => q.opts.episode);
    sp.say('Neues Ziel: Hanau. Dreihundert Kilometer.', 'board', { priority: true, stale: Infinity, onDrop: () => window.__kpWeg.push('Navi') });
    return dauer;
  });
  befund(sprechdauer > 30 * 60, `R35-D1: Der Prüfsatz kann während der Klick-Probe enden (${sprechdauer} s)`);
  for (const t of ['KeyC', 'KeyC', 'KeyM', 'KeyM']) {
    await taste(t);
    befund(await page.evaluate(() => !!window.__kpSatz && __MA.game.speech.current === window.__kpSatz), `R35-D1: Nach ${t} läuft nicht mehr derselbe Satz`);
  }
  const ausD1 = await page.evaluate(() => {
    const sp = __MA.game.speech;
    const r = { folge: sp.inEpisode, spricht: sp.current?.text.slice(0, 22) ?? null, wartet: sp.queue.map((q) => q.text.slice(0, 22)), weg: window.__kpWeg };
    delete window.__kpSatz;
    sp.episode(false);
    __MA.menus.h.setting('speech', true);
    return r;
  });
  befund(ausD1.folge && ausD1.spricht === 'Willkommen bei Brunnen' && ausD1.wartet.includes('Neues Ziel: Hanau. Dre') && !ausD1.weg.length, `R35-D1: Mit Sprache aus leeren C und M in der Fahrt die Sprachausgabe (${JSON.stringify(ausD1)})`);
  await fahre(6);

  // BR2 (Audit 9): Was das Spiel ohne Geste spricht und spielt (Spielschleife, Zeitgeber, Chat), hat seine Freigabe
  // vorher in einer echten Geste bekommen – die Sprachausgabe und jedes <audio>-Element (Radio, Wololo)
  schritt = 'Zustände (BR2): Ton in einer Geste freigegeben';
  const geste = await page.evaluate(() => window.__geste);
  const erste = new Map();
  for (const c of geste) if (!erste.has(c.ziel)) erste.set(c.ziel, c);
  const ohneGeste = [...erste.values()].filter((c) => !c.in || c.in.startsWith('künstlich'));
  pruefe(erste.has('Sprache') && geste.some((c) => !c.in), `BR2: Die Probe sah das Spiel nicht ohne Geste sprechen und spielen (${geste.length} Aufrufe)`);
  befund(erste.size >= 3 && !ohneGeste.length, `BR2: ${erste.size} Ziele, ohne Freigabe in einer echten Geste: ${ohneGeste.map((c) => `${c.ziel} („${c.text}“ ${c.in || 'in keiner Geste'})`).join(', ') || '–'}`);

  schritt = 'Zustände';
  for (const o of offen) console.error(`  ✗ ${o}`);
  pruefe(!offen.length, `${offen.length} von 10 Zuständen halten nicht (oben)`);
}
// (KLICK_AB=zustand, KLICK_AB=szenen: nur dieser Teil, dann ist die Probe fertig)
const NUR_EIN_TEIL = new Error('nur ein Teil');

try {
  let t0 = Date.now();
  const zeit = (was) => {
    console.log(`✓ ${was} (${((Date.now() - t0) / 1000).toFixed(0)} s, ${klicks} Klicks bisher)`);
    t0 = Date.now();
  };

  // nur zum Entwickeln der Probe: 'fahrt' überspringt Titel und Geld, 'zustand' prüft nur die Zustände, 'szenen' nur die
  // Szenen auf dem Handy
  const ab = process.env.KLICK_AB || '';
  if (ab === 'startzeit') {
    await oeffne({ viewport: { width: 800, height: 500 }, hasTouch: true, isMobile: true });
    await klick('.screen-title [data-action="settings"]', 'Titel: Einstellungen');
    await startzeitWahl(false);
    await page.keyboard.press('Escape');
    await page.evaluate(() => { __MA.start(); __MA.skipIntro(); });
    await bisFahrt('Startzeit: keine Fahrt');
    await page.evaluate(() => __MA.pause());
    await klick('.screen-pause [data-action="settings"]', 'Pause: Einstellungen');
    await startzeitHandy();
    zeit('Startzeit im Titel und in der Pause');
    throw NUR_EIN_TEIL;
  }
  if (ab === 'zustand') {
    // (die Zustände laden ihre Seite selbst)
    await zustaende();
    zeit('Zustände (Audit 8)');
    throw NUR_EIN_TEIL;
  }
  if (ab === 'szenen') {
    await szenenAmHandy();
    zeit('Handy hochkant: Kaugummiautomat und Weihnachtsmarkt');
    throw NUR_EIN_TEIL;
  }

  // ---------- Titel ----------
  schritt = 'Laden';
  await oeffne();
  if (!ab) {
    await ruhe();
    pruefe(await page.evaluate(() => document.activeElement?.dataset.action === 'start'), 'Der Beta-Knopf nimmt „Losfahren“ den Fokus');
    await klick('.screen-title .title-beta', 'Titel: Beta');
    pruefe((await wo()).menu === 'update' && await page.isVisible('.screen-update [data-action="laden"]'), 'Beta fragt nicht nach dem Update');
    await page.keyboard.press('Escape');
    await ruhe();
    pruefe((await wo()).menu === 'title', 'Esc schließt die Update-Frage nicht');
    await klick('.screen-title [data-action="settings"]', 'Titel: Einstellungen');
    await klick('[aria-controls="jahreszeiten"]', 'Jahreszeiten öffnen');
    await page.keyboard.press('Escape');
    pruefe((await wo()).menu === 'settings' && !await page.isVisible('#jahreszeiten'), 'Esc soll nur die Jahreszeiten schließen');
    for (const wahl of ['fruehling', 'sommer', 'herbst', 'winter', 'datum']) {
      await klick('[aria-controls="jahreszeiten"]', 'Jahreszeiten öffnen');
      await klick(`#jahreszeiten [data-value="${wahl}"]`, 'Jahreszeit wählen');
      const passt = await page.evaluate((w) => __MA.save.settings.jahreszeit === w && __MA.welt.towns.kalender.wahl === w, wahl);
      pruefe(passt && !await page.isVisible('#jahreszeiten'), `Jahreszeit ${wahl} am Titel nicht übernommen`);
    }
    await startzeitWahl(false);
    await page.keyboard.press('Escape');
    await ruhe();
    await durchsuche();
  }
  if (!ab) for (const m of ['shop', 'karte', 'album', 'controls', 'settings', 'about', 'update']) pruefe(menues.has(m), `Untermenü ${m} aus dem Titel nicht erreicht`);
  zeit('Titel: jedes Menü und Untermenü, Karte angetippt');

  // ---------- Hörprobe ----------
  if (!ab) {
    schritt = 'Hörprobe';
    fehler.push(...(await hoerProbe(page)));
    zeit('Hörprobe: jedes Geräusch ist in seiner Lage zu hören');
  }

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
    // (ein Klick gleich nach einem Kauf gehört zu dessen Geste und kauft nichts: menus.js nochKauf, KAUF_PAUSE)
    await page.waitForTimeout(550);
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
  await mitRueckfrage('quit', true, 'Pause: Stream beenden');
  for (let i = 0; i < 400 && (await wo()).menu !== 'over'; i++) await fahre(15);
  pruefe((await wo()).menu === 'over', 'nach „Stream beenden“ kein Abspann');
  await durchsuche();
  await klick('.screen-over [data-action="menu"]', 'Abspann: Hauptmenü');
  await warteAuf(() => __MA.state === 'title' && __MA.menus.current === 'title', null, '„Hauptmenü“ im Abspann führt nicht zum Titel');
  await klick('.screen-title [data-action="start"]', 'Titel: noch einmal Losfahren');
  await bisFahrt('die zweite Fahrt beginnt nicht');
  await pause('zweite Fahrt: Esc');
  await mitRueckfrage('restart', true, 'Pause: Neustart');
  await bisFahrt('„Neustart“ in der Pause startet keine Fahrt');
  await pause('dritte Fahrt: Esc');
  await mitRueckfrage('quit', false, 'Pause: Stream beenden');
  for (let i = 0; i < 400 && (await wo()).menu !== 'over'; i++) await fahre(15);
  await klick('.screen-over [data-action="restart"]', 'Abspann: Nochmal fahren');
  await bisFahrt('„Nochmal fahren“ im Abspann startet keine Fahrt');
  zeit('Abspann: jedes Menü, Hauptmenü, Neustart aus der Pause, Nochmal fahren');

  // ---------- Handy ----------
  schritt = 'Handy: Laden';
  await oeffne({ viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true });
  schritt = 'Handy: Losfahren';
  await page.tap('.screen-title [data-action="start"]', { timeout: LOS });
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

  // Zwei Finger auf dem Fahrbild dürfen die Seite nicht zoomen (Audit 11, R6-H2, 19.12.2026: bis 5-fach, Pedale und
  // Lenkfläche lagen danach außerhalb des Bilds). Was beim Fahren eine Berührung annimmt (Raster über das ganze Bild),
  // hat touch-action: none; dazu einmal wirklich zwei Finger auf der Bildmitte auseinander.
  schritt = 'Handy: zwei Finger auf dem Bild';
  const zoombar = await page.evaluate(() => {
    const frei = new Set();
    for (let y = 4; y < innerHeight; y += 12) {
      for (let x = 4; x < innerWidth; x += 12) {
        const e = document.elementFromPoint(x, y);
        if (!e) continue;
        let none = false;
        for (let n = e; n && !none; n = n.parentElement) none = getComputedStyle(n).touchAction === 'none';
        // (✕ auf „So steuerst du“: ein kleiner Knopf, zwei Finger passen nicht darauf)
        if (!none && !e.closest('.hint-close')) frei.add(e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + String(e.className).split(' ').join('.'));
      }
    }
    return [...frei];
  });
  pruefe(!zoombar.length, `beim Fahren nehmen Berührungen an, ohne touch-action: none: ${zoombar.join(', ')}`);
  {
    const cdpZ = await page.context().newCDPSession(page);
    const { w, h } = await page.evaluate(() => ({ w: innerWidth, h: innerHeight }));
    const f = (i) => [{ x: w / 2 - 20 - i * 10, y: h * 0.4, id: 1 }, { x: w / 2 + 20 + i * 10, y: h * 0.4, id: 2 }];
    await cdpZ.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: f(0) });
    for (let i = 1; i <= 15; i++) await cdpZ.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: f(i) });
    await cdpZ.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await ruhe();
    const zoom = await page.evaluate(() => visualViewport.scale);
    pruefe(zoom === 1, `zwei Finger auf dem Bild zoomen die Seite (${zoom.toFixed(2)}-fach)`);
    await cdpZ.detach();
  }
  zeit('Handy: zwei Finger auf dem Bild zoomen nicht');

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
  // Auf dem Regler ansetzen und die Liste hochwischen: Das Aufsetzen allein hat in Chromium
  // schon die Lautstärke verstellt. Ein gezielter Tipp an dieselbe Stelle soll sie weiter ändern.
  await klick('.screen-pause [data-action="settings"]', 'Handy hochkant: Einstellungen');
  const mitte = await page.$eval('.settings-card input[data-key="steerSens"]', (r) =>
    Number(r.value) === 0.5 && r.getAttribute('aria-valuetext') === '50 %' && __MA.game.player.opts.sens === 0.5);
  pruefe(mitte, 'Die Lenkempfindlichkeit steht beim ersten Start nicht auf 50 %');
  const regler = '.settings-card input[data-key="volume"]';
  const stand = () => page.$eval(regler, (r) => ({
    wert: Number(r.value), gespeichert: __MA.save.settings.volume,
    text: r.getAttribute('aria-valuetext'), y: r.closest('.card').scrollTop,
  }));
  const alt = await stand();
  const punkt = () => page.$eval(regler, (r, anteil) => {
    const b = r.getBoundingClientRect();
    return { x: b.left + b.width * anteil, y: b.top + b.height / 2 };
  }, alt.wert > 0.5 ? 0.2 : 0.8);
  const finger = await punkt();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [finger] });
  for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: finger.x, y: finger.y - 20 * i }] });
  await ruhe();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await ruhe();
  const neu = await stand();
  pruefe(neu.y > alt.y && neu.wert === alt.wert && neu.gespeichert === alt.gespeichert && neu.text === alt.text,
    `Wischen über Lautstärke: ${JSON.stringify(alt)} → ${JSON.stringify(neu)}`);
  const ziel = await punkt();
  await page.touchscreen.tap(ziel.x, ziel.y);
  const tipp = await stand();
  pruefe(tipp.wert !== alt.wert && tipp.gespeichert === tipp.wert && tipp.text === Math.round(tipp.wert * 100) + ' %', 'Lautstärke per Tipp nicht übernommen');
  await startzeitHandy();
  await klick('.screen-settings [data-action="back"]', 'Handy hochkant: Zurück in die Pause');
  await klick('.screen-pause [data-action="resume"]', 'Handy hochkant: Weiter');
  zeit('Handy hochkant: ⏸ gehalten, Pause und Weiter');

  // BrunnenTV auf dem Handy (Code-Audit 11 R64-A6, 22.12.2026): In der Folge stehen nur Pause und Hupe da – die anderen
  // Knöpfe tun dort nichts und lagen auf Herrn Schönnbruns Wertung. Und „Strom“, den ein Finger beim Halt noch hielt, ist
  // los: Nach der Folge stehen alle Knöpfe wieder da, und der Wagen steht, bis der Spieler neu drückt.
  schritt = 'Handy hochkant: BrunnenTV';
  // (die Spielschleife steht: Erst das nächste Bild nach „Weiter“ zeigt die Knöpfe wieder)
  await fahre();
  await ruhe();
  const vorher = await touchKnoepfe();
  pruefe(/t-gas/.test(vorher), `Handy: vor der Folge ist „Strom“ nicht zu sehen (${vorher})`);
  const daumen = await page.$eval('.t-gas', (b) => {
    const r = b.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  await page.evaluate(() => {
    __MA.game.endless = true;
    __MA.game.player.maxHits = 1e6;
    __MA.xxl.target('Hanau');
    window.__KP_ZIEL = __MA.trip.target;
    __MA.xxl.warpTo('spot', 60, 40000);
  });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [daumen] });
  await ruhe();
  const gehalten = await page.evaluate(() => __MA.input.touch.gas);
  // (ohne Bild und ohne Gebote bis zum Brunnen, wie UT-6 in den Zuständen)
  for (let i = 0; i < 90 && !(await page.evaluate(() => __MA.tv.on)); i++) {
    await page.evaluate(() => {
      __MA.xxl.auto = true;
      __MA.game.T.bid = Math.max(__MA.game.T.bid, 99);
      const T = __MA.trip;
      if (T.target >= 0 && T.target !== window.__KP_ZIEL && !T.visited.includes(window.__KP_ZIEL)) T.setTarget(window.__KP_ZIEL);
      __MA.step(1, 1 / 30, false);
    });
  }
  const inDerFolge = { on: await page.evaluate(() => __MA.tv.on), knoepfe: await touchKnoepfe(), strom: await page.evaluate(() => __MA.input.touch.gas) };
  pruefe(gehalten && inDerFolge.on, `Handy: keine Folge BrunnenTV in Hanau, oder „Strom“ war nicht gehalten (${JSON.stringify({ gehalten, ...inDerFolge })})`);
  pruefe(inDerFolge.knoepfe === 't-horn t-pause' && !inDerFolge.strom, `Handy: in der Folge stehen „${inDerFolge.knoepfe}“ statt nur Pause und Hupe, Strom gehalten: ${inDerFolge.strom}`);
  await page.evaluate(() => (__MA.xxl.auto = false));
  for (let i = 0; i < 40 && (await page.evaluate(() => __MA.tv.on)); i++) await page.evaluate(() => __MA.step(1, 1 / 30, false));
  const danach = await page.evaluate(() => {
    __MA.step(1, 1 / 30, false);
    return { on: __MA.tv.on, kmh: Math.round(__MA.game.player.kmh) };
  });
  pruefe(!danach.on && danach.kmh === 0 && (await touchKnoepfe()) === vorher, `Handy: nach der Folge ${JSON.stringify(danach)}, Knöpfe „${await touchKnoepfe()}“ statt „${vorher}“`);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  zeit('Handy hochkant: in der Folge BrunnenTV nur Pause und Hupe, danach alle Knöpfe und ein stehender Wagen');

  await szenenAmHandy();
  zeit('Handy hochkant: am Kaugummiautomaten und am Weihnachtsmarkt nur die Knöpfe, die etwas tun, das Mitbringsel ist frei');

  // ---------- Zustände (Audit 8) ----------
  await zustaende();
  zeit('Zustände (Audit 8, 9): Radio, Standbild, Gamepad-Regler, Punktdichte, Kontextverlust, Fehlerkasten, Ton in der Geste');

  if (!ab) for (const a of ['start', 'restart', 'resume', 'quit', 'quitnein', 'quitja', 'restartnein', 'restartja', 'menu', 'buy', 'back', 'karte', 'shop', 'settings', 'startort']) pruefe(gedrueckt.has(a), `Knopf „${a}“ wurde nie gedrückt`);
  pruefe(!fehler.length, `${fehler.length} Fehler der Seite`);
  console.log(`\nKlick-Probe grün: ${klicks} Klicks, Tipps und Tasten in ${menues.size} Menüs, ${gedrueckt.size} verschiedene Knöpfe`);
} catch (e) {
  if (e === NUR_EIN_TEIL) {
    if (!fehler.length) console.log(`\nKlick-Probe (nur KLICK_AB=${process.env.KLICK_AB}) grün`);
  } else {
    console.error(`✗ ${schritt}: ${e.message.split('\n')[0]}`);
    if (process.env.KLICK_BILD && page) await page.screenshot({ path: process.env.KLICK_BILD }).catch(() => {});
    process.exitCode = 1;
  }
} finally {
  if (fehler.length) {
    console.error(`Fehler in der Seite (${fehler.length}):\n  ${[...new Set(fehler)].slice(0, 20).join('\n  ')}`);
    process.exitCode = 1;
  }
  await browser.close();
}
