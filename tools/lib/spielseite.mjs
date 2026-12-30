// Das gebaute Spiel (docs/index.html?debug) in einem Chromium ohne Fenster, für Prüfstände, die Bilder brauchen:
// tools/welt-probe.mjs, tools/bilderbogen.mjs. Wiederholbar: Der Zufall hat einen festen Keim, die Spielschleife steht
// vom ersten Bild an, die Uhr ab dem Titel (auf einer festen Zeit), Zeitgeber der Seite laufen mit dieser Uhr, und die
// Welt läuft nur mit __MA.step weiter. Zwei Läufe auf demselben Rechner geben Pixel für Pixel dieselben Bilder
// (geprüft 29.11.2026: 8 von 8 Halten gleich; vorher wichen alle ab, weil Mini Adam je nach Tempo des Rechners winkte).
//
//   const s = await oeffne({ keim: 7 });      // lädt bis zum Titel, startet die Fahrt, hält die Spielschleife an
//   await s.stelle({ zu: 'land' });           // an eine Stelle springen (__MA.xxl.warpTo), Welt aufbauen lassen
//   const b = await s.bild();                 // { w, h, data } (RGBA wie pngjs), genau der Stand, kein Schritt weiter
//   await s.zu();
//
// Die Grafik rechnet die CPU (SwiftShader): ein Bild von 640 × 360 dauert rund eine Sekunde. Bilder deshalb klein
// halten und zählen.
import { chromium, webkit } from 'playwright';
import { spielserver } from './spielserver.mjs';
import { PNG } from 'pngjs';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { wegenSperre, zeigtFehler } from './konsole.mjs';
import { einrichten } from './bildpunkte.mjs';
import { mitschreiben } from './fassungen.mjs';

const HIER = dirname(fileURLToPath(import.meta.url));
export const DOCS = join(HIER, '..', '..', 'docs');

/** Vor dem ersten Script der Seite: fester Zufall und eine Uhr, die sich anhalten lässt (window.__UHR.halt()). */
function vorab([keim, datum]) {
  let a = null;
  // (neu geladen, neuLaden: ein anderer Zufall. Mit demselben bekäme der Tab dieselbe Kennung wie vor dem Laden, main/tabs.js,
  // und hielte den Zwischenstand des alten Streams für seinen eigenen, statt ihn zu buchen. Welche Ladung das ist, sagt die
  // Probe, zaehleLadung, nicht die Seite. Auf einer Seite von file:// überlebt dort nämlich nichts sicher: Fasst ein Script vor
  // dem ersten der Seite den localStorage oder sessionStorage an, ist er in Chromium nach dem Neuladen oft leer, und zwar für
  // die ganze Seite, so war mitten im Dauertest der Spielstand weg. Und WebKit vergisst den Namen des Fensters, 30.12.2026)
  const saeen = () => (window.__KEIM = a = (keim + (window.__LADUNG || 0) * 7919) >>> 0);
  // gezählt (welt-probe: zufall.json, der Bilderbogen vergleicht die Zahl mit main); was in ohneWurf (src/util.js)
  // entsteht, zieht aus einer eigenen Folge und zählt nicht
  window.__ZUFALL = 0;
  Math.random = () => {
    window.__ZUFALL++;
    if (a === null) saeen(); // erst jetzt: In welcher Reihenfolge die Scripte vor der Seite laufen, ist nicht festgelegt
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pn = performance.now.bind(performance);
  const dn = Date.now.bind(Date);
  let fest = null;
  performance.now = () => (fest ? fest.p : pn());
  Date.now = () => (fest ? fest.d : dn());
  // Zeitgeber (setTimeout, setInterval): Solange die Uhr steht, laufen sie nicht nach der echten Zeit, sondern mit der
  // stehenden Uhr – vor(ms) führt aus, was in diesen ms fällig wird, in der Reihenfolge ihrer Fälligkeit. Sonst sagte
  // etwa die Sprachausgabe (speech.js) ihren Satz je nach Rechner früher oder später zu Ende, und Mini Adam winkte in
  // einem Lauf und im nächsten nicht.
  const echt = { st: window.setTimeout.bind(window), ct: window.clearTimeout.bind(window), si: window.setInterval.bind(window), ci: window.clearInterval.bind(window) };
  const wartend = new Map();
  let nr = 1e6;
  const plane = (fn, ms, args, alle) => {
    const id = ++nr;
    wartend.set(id, { at: fest.p + Math.max(0, Number(ms) || 0), fn, args, alle: alle ? Math.max(1, Number(ms) || 0) : 0, nr: id });
    return id;
  };
  window.setTimeout = (fn, ms, ...args) => (fest && typeof fn === 'function' ? plane(fn, ms, args, false) : echt.st(fn, ms, ...args));
  window.setInterval = (fn, ms, ...args) => (fest && typeof fn === 'function' ? plane(fn, ms, args, true) : echt.si(fn, ms, ...args));
  window.clearTimeout = (id) => (wartend.has(id) ? wartend.delete(id) : echt.ct(id));
  window.clearInterval = (id) => (wartend.has(id) ? wartend.delete(id) : echt.ci(id));
  // die Spielschleife steht vom ersten Bild an (__MA.frozen): Jedes echte Bild vor der Fahrt rückte die Spielzeit (simT)
  // und den Zufall weiter, und wie viele es bis zum Titel sind, hängt vom Rechner ab
  let ma;
  Object.defineProperty(window, '__MA', {
    configurable: true,
    get: () => ma,
    set: (v) => {
      ma = v;
      if (v && typeof v === 'object') v.frozen = true;
    },
  });
  // Die Uhr steht ab dem ersten Bild des Titels (Marke ma:frame, main.js boot): Kurz danach baut das Spiel die Netze aller
  // Fahrzeuge vorab (prewarmVehicles). Nach der echten Uhr hing es vom Rechner ab, ob das noch am Titel geschah oder erst
  // in der Fahrt, und mit ihm die ganze Zufallsfolge (24.12.2026: Ein schnelleres erstes Bild verschob sie um 2873 Zahlen)
  const mark = performance.mark.bind(performance);
  performance.mark = (name, ...a) => {
    if (name === 'ma:frame') window.__UHR.halt();
    return mark(name, ...a);
  };
  window.__UHR = {
    // ab jetzt eine feste Zeit: dieselbe in jedem Lauf (nur vorwärts, damit nichts rückwärts läuft)
    halt() {
      fest = { p: Math.max(pn(), 600_000), d: datum };
    },
    // die stehende Uhr um ms vorstellen und fällige Zeitgeber ausführen
    vor(ms) {
      if (!fest) return;
      const ende = fest.p + ms;
      const d0 = fest.d - fest.p;
      for (;;) {
        let next = null;
        for (const w of wartend.values()) if (w.at <= ende && (!next || w.at < next.at || (w.at === next.at && w.nr < next.nr))) next = w;
        if (!next) break;
        fest = { p: Math.max(fest.p, next.at), d: Math.max(fest.p, next.at) + d0 };
        if (next.alle) next.at += next.alle;
        else wartend.delete(next.nr);
        next.fn(...next.args);
      }
      fest = { p: ende, d: ende + d0 };
    },
  };
}

/** Eine weitere Ladung derselben Seite. Bei jedem neuLaden kommt dieses Script einmal mehr vor die Seite. */
function zaehleLadung() {
  window.__LADUNG = (window.__LADUNG || 0) + 1;
}

/**
 * Öffnet das Spiel und fährt los. opt: keim (Zufall), breite, hoehe, docs (Ordner mit index.html und game.js, sonst
 * docs/ dieses Repos), hud (false blendet das HUD aus: Seine Animationen laufen nach der echten Uhr und machten jedes
 * Bild anders), fahrt (false: am Titel stehen bleiben), ton (false: stumm), datum (die feste Uhr der Seite in ms, sonst
 * der 29.11.2026, 12 Uhr UTC: ein Sommer-Stream – die Szenen-Probe stellt den Dezember ein, für Frost und Eis), punkte
 * (false: die Probe sucht kaputte Bildpunkte selbst; sonst steht jeder, den bild() findet, unter den Fehlern der Seite),
 * beimLaden (zusätzliche Funktion im Browser vor dem ersten Script, etwa für die Grafikgrenzen der Welt-Probe), handy (mit
 * Touch, wie auf dem Handy), browser ('webkit': die Technik von Safari, sonst Chromium), ohneNetz (true: keine Anfrage ins
 * Internet – sonst hörte eine Probe stundenlang bei echten Radiosendern zu).
 */
export async function oeffne(opt = {}) {
  const { docs = DOCS } = opt;
  const index = join(resolve(docs), 'index.html');
  if (!existsSync(join(resolve(docs), 'game.js'))) throw new Error(`${join(docs, 'game.js')} fehlt: zuerst „npm run build“`);
  const browser = opt.browser === 'webkit' ? await webkit.launch() : await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  let server;
  try {
    if (opt.browser === 'webkit') server = await spielserver(dirname(index));
    return await spielseite(browser, index, opt, server);
  } catch (e) {
    // Vor der Rückgabe kann der Aufrufer noch kein zu() ausführen. Den Startfehler erhalten,
    // auch wenn Chromium inzwischen selbst abgebrochen ist.
    server?.close();
    await browser.close().catch(() => {});
    throw e;
  }
}

async function spielseite(browser, index, opt, server) {
  const { keim = 1, breite = 640, hoehe = 360, hud = false, fahrt = true, datum = Date.UTC(2026, 10, 29, 12), punkte = true } = opt;
  const page = await (await browser.newContext({ viewport: { width: breite, height: hoehe }, deviceScaleFactor: 1, ...(opt.handy ? { hasTouch: true, isMobile: true } : {}) })).newPage();
  const fehler = [];
  let bilder = 0;
  const gesperrt = new Set(); // diese Abrufe hat die Probe selbst verhindert, ihre Meldungen zählen nicht als Fehler
  if (opt.ohneNetz) await page.route(/^https?:/, (weg) => {
    if (server && new URL(weg.request().url()).origin === server.origin) return weg.continue();
    gesperrt.add(weg.request().url());
    return weg.abort();
  });
  // („ResizeObserver loop …“ meldet WebKit als Fehler, obwohl nichts kaputt ist: safari-probe.mjs)
  page.on('pageerror', (e) => {
    if (/^ResizeObserver loop (completed with undelivered notifications|limit exceeded)\.?$/.test(e.message)) return;
    const stelle = e.stack?.split('\n').find((l) => /game\.js[^:]*:\d+/.test(l));
    fehler.push('Seitenfehler: ' + e.message + (stelle ? ' ' + stelle.trim() : ''));
  });
  // (auch Warnungen der Grafik: WebGL und three.js melden ihre Fehler so – lib/konsole.mjs)
  page.on('console', (m) => {
    if (zeigtFehler(m) && !wegenSperre(m, gesperrt)) fehler.push(`Konsole: ${m.text()}`);
  });
  await page.addInitScript(vorab, [keim, datum]);
  await page.addInitScript(mitschreiben);
  if (opt.beimLaden) await page.addInitScript(opt.beimLaden);
  // SPIEL_QUERY: weitere Schalter der Seite, etwa für einen Prototyp hinter ?debug
  // (nur bis die Seite steht: Auf „load“ wartete Playwright höchstens 30 s, in der CI zu kurz – Code-Audit 10, P3)
  const url = server ? server.origin + '/index.html' : pathToFileURL(index).href;
  await page.goto(url + '?debug' + (process.env.SPIEL_QUERY || ''), { waitUntil: 'commit', timeout: 90_000 });
  await page.waitForFunction(() => window.__MA && __MA.state === 'title', null, { timeout: 120_000, polling: 250 });
  const ev = (fn, arg) => page.evaluate(fn, arg);
  // Am Titel steht die Welt ganz da (main.js boot): Ein Bau, der noch in Raten entsteht (xxl/raten.js), zöge je nach Rechner
  // verschieden viel Zufall, und zwei Läufe sähen nicht gleich aus. (?.: Der Vergleich fährt auch ältere Fassungen)
  const offen = await ev(() => {
    const w = __MA.xxl?.world;
    return w?.raten ? w.raten.offen.length + [...w.towns.items.values()].filter((t) => t.bau?.offen || t.stueck?.offen).length : 0;
  });
  if (offen) throw new Error(`Am Titel sind noch ${offen} Bauten in Arbeit: Der Lauf hinge vom Rechner ab`);
  await ev(() => {
    __MA.menus.h.setting('sound', false);
    __MA.menus.h.setting('speech', false);
  }).catch(() => {});
  if (!hud) await page.addStyleTag({ content: '#hud, .hud, .screen, .toast, .tips, .errbox { visibility: hidden !important; animation: none !important; }' });

  const s = {
    page, browser, fehler, ev, breite, hoehe,
    /** Fahrt starten, Startszene überspringen, Spielschleife und Uhr anhalten: Ab hier läuft nur noch, was schritt() fährt. */
    async losfahren() {
      // Spielschleife und Uhr halten schon am Titel an: Wie viele echte Bilder bis zur Fahrt liefen, hinge sonst vom
      // Rechner ab, und jedes Bild zieht Zufall (Verkehr, Winken, Chat) – zwei Läufe sähen nie gleich aus
      await ev(() => {
        __MA.frozen = true;
        window.__UHR.halt();
        __MA.tips?.stop?.();
        __MA.start();
        __MA.skipIntro();
        for (let i = 0; i < 300 && __MA.state !== 'drive'; i++) __MA.step(1 / 30);
        __MA.xxl.auto = true;
      });
      const st = await ev(() => __MA.state);
      if (st !== 'drive') throw new Error(`Die Fahrt startet nicht (Zustand ${st})`);
      await s.schritt(0.5);
    },
    /** Die Welt um sek Sekunden weiterlaufen lassen (Bilder zu je dt). Nur das letzte Bild wird gezeichnet. */
    schritt(sek, dt = 1 / 30) {
      return ev(([a, b]) => {
        window.__UHR.vor(a * 1000);
        __MA.step(a, b);
      }, [sek, dt]);
    },
    /**
     * An eine Stelle der Reise springen und die Welt dort fertig bauen lassen. wo: { vor: Meter (einfach weiter) } oder
     * { zu: Art (__MA.xxl.warpTo: 'land', 'stadt', 'zub', 'ab', 'fork', 'exit', 'merge', 'conn', 'spot'), davor, max },
     * dazu wahl ('exit' | 'stay' | null: wie Autopilot und Sprünge an Gabelungen entscheiden), sicht ('cockpit' |
     * 'drone'), regen (0…1). Gibt zurück, wo der Wagen steht: { s, sec, state }.
     */
    async stelle(wo = {}) {
      const r = await ev((w) => {
        if (__MA.state !== 'drive') return { state: __MA.state };
        if (w.wahl !== undefined) __MA.xxl.choose(w.wahl);
        if (w.zu) __MA.xxl.warpTo(w.zu, w.davor ?? 50, w.max ?? 60000);
        else if (w.vor) __MA.xxl.warp(w.vor);
        if (w.sicht) __MA.view = w.sicht;
        if (w.regen !== undefined) __MA.rain(w.regen);
        return null;
      }, wo);
      if (r) return r;
      await s.setzen();
      return s.wo();
    },
    /** Die Welt baut in Raten (Orte, Wahrzeichen): ein paar Bilder laufen lassen, bis alles steht. */
    async setzen(bilder = 6) {
      // (__MA.step zeichnet nur das letzte seiner Bilder; gebaut wird in jedem)
      await s.schritt(bilder / 30);
    },
    wo() {
      return ev(() => ({ s: Math.round(__MA.game.player.s), sec: __MA.trip ? __MA.trip.section.kind : null, state: __MA.state, kmh: Math.round(__MA.game.player.speed * 3.6) }));
    },
    /**
     * Den Stand noch einmal zeichnen und als Bild holen: { w, h, data } (RGBA, Zeilen von oben). Zeichnen und Lesen
     * geschehen in einem Zug, sonst ist die Leinwand schon wieder leer. mal: so oft wird vorher gezeichnet.
     */
    async bild(mal = 2) {
      if (punkte && !bilder++) await einrichten(s);
      const [url, K] = await ev(([n, p]) => {
        // zweimal: Facecam und Seitenfenster filmen nur jedes zweite Bild (außen genügt einmal)
        for (let i = 0; i < n; i++) __MA.redraw();
        return [__MA.renderer.domElement.toDataURL('image/png'), p ? window.__kaputtePunkte() : null];
      }, [mal, punkte]);
      if (K?.n) fehler.push(`${K.n} kaputte Bildpunkte im ${bilder}. Bild (x, y, Farbe: ${K.orte[0].join(', ')}), gemalt von ${await ev(() => window.__werMaltSie())}`);
      const png = PNG.sync.read(Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
      return { w: png.width, h: png.height, data: png.data };
    },
    /**
     * Shader-Programme, die erst nach dem Laden entstanden (je ein Stück des Schlüssels): Auf einer echten Grafikkarte
     * stockt dafür das Bild. Ohne das der Proben selbst (lib/bildpunkte.mjs).
     */
    neueProgramme() {
      return ev(() => {
        const R = __MA.renderer;
        const eigen = window.__PUNKTE && R.properties.get(window.__PUNKTE.mat).currentProgram;
        return R.info.programs.filter((p) => p !== eigen && !window.__PROGRAMME.has(p.cacheKey)).map((p) => p.cacheKey.slice(-60));
      });
    },
    /**
     * Programme, die nach dem Laden zum ersten Mal in eine Art von Zielbild gezeichnet haben (Material, Netz, Zielbild):
     * Auch dafür stockt das Bild auf einer echten Grafikkarte (lib/fassungen.mjs).
     */
    neueFassungen() {
      return ev(() => window.__FASSUNGEN.neu);
    },
    /**
     * Die Kamera für alle folgenden Bilder versetzen: fn(camera, carMatrix, arg) läuft in der Seite nach der Kamera des
     * Spiels (__MA.camHook); null stellt das wieder ab. fn als Text einer Funktion.
     */
    kamera(fn, arg) {
      return ev(([f, a]) => {
        __MA.camHook = f ? ((g) => (c, m) => g(c, m, a))(new Function(`return (${f})`)()) : null;
      }, [fn ? fn.toString() : null, arg]);
    },
    /** Die Seite neu laden, bis der Titel wieder steht (der Spielstand bleibt). */
    async neuLaden() {
      const vor = await ev(() => window.__KEIM);
      await page.addInitScript(zaehleLadung);
      await page.reload({ waitUntil: 'commit', timeout: 90_000 });
      await page.waitForFunction(() => window.__MA && __MA.state === 'title' && performance.getEntriesByName('ma:frame').length, null, { timeout: 120_000, polling: 250 });
      const nach = await ev(() => window.__KEIM);
      if (nach === vor || !Number.isFinite(nach)) throw new Error(`Die neu geladene Seite würfelt wie die alte (Keim ${nach} nach ${vor}): Ihr Tab hätte dieselbe Kennung, und der alte Stream ginge verloren`);
    },
    async zu() {
      server?.close();
      await browser.close();
    },
  };
  await ev(() => (window.__PROGRAMME = new Set(__MA.renderer.info.programs.map((p) => p.cacheKey))).size);
  if (fahrt) await s.losfahren();
  return s;
}

/** Ein Bild { w, h, data } als PNG-Datei ablegen. */
export function alsPng(b) {
  const png = new PNG({ width: b.w, height: b.h });
  png.data.set(b.data);
  return PNG.sync.write(png);
}

/** Breite des Stegs zwischen Bildern nebeneinander (der Bilderbogen teilt die Bilder der Welt-Probe daran auf). */
export const STEG = 4;

/** Bilder nebeneinander (gleiche Höhe vorausgesetzt), mit einem schmalen Steg dazwischen. */
export function nebeneinander(bilder, steg = STEG) {
  const h = Math.max(...bilder.map((b) => b.h));
  const w = bilder.reduce((a, b) => a + b.w, 0) + steg * (bilder.length - 1);
  const data = Buffer.alloc(w * h * 4, 255);
  let x0 = 0;
  for (const b of bilder) {
    for (let y = 0; y < b.h; y++) Buffer.from(b.data.buffer, b.data.byteOffset + y * b.w * 4, b.w * 4).copy(data, (y * w + x0) * 4);
    x0 += b.w + steg;
  }
  return { w, h, data };
}
