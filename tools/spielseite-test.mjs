// Ein fehlgeschlagener Start darf keinen Browser hinterlassen. Kein echter Browser im Node-Prüfstand.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mock } from 'node:test';
import vm from 'node:vm';
import { chromium, webkit } from 'playwright';
import { oeffne } from './lib/spielseite.mjs';

/** Die Startscripte in einer leeren Seite ausführen: ihr Keim und die ersten zehn Zufallszahlen. */
function laden(skripte) {
  const merken = { get() { throw new Error('Ein Startscript merkt sich etwas in der Seite'); }, set() { throw new Error('Ein Startscript merkt sich etwas in der Seite'); } };
  const seite = { performance: { now: () => 0, mark() {} }, setTimeout() {}, clearTimeout() {}, setInterval() {}, clearInterval() {} };
  seite.window = seite;
  Object.defineProperties(seite, { localStorage: merken, sessionStorage: merken, name: merken });
  for (const [fn, arg] of skripte) vm.runInNewContext(`(${fn})(${JSON.stringify(arg)})`, seite);
  const wuerfe = vm.runInNewContext('Array.from({ length: 10 }, Math.random).join()', seite);
  return { wuerfe, keim: seite.__KEIM };
}

const docs = mkdtempSync(join(tmpdir(), 'spielseite-'));
try {
  writeFileSync(join(docs, 'game.js'), '');
  const fehler = new Error('Titel nicht erreichbar');
  let schliessen = 0;
  let abbruch;
  const skripte = []; // was vor dem ersten Script der Seite läuft
  const eigene = () => skripte.filter(([fn]) => /__LADUNG/.test(fn)); // die über den Zufall bestimmen
  let zaehlt = true;
  const page = {
    on() {},
    async addInitScript(...skript) { skripte.push(skript); },
    async reload() {},
    async goto() {},
    async waitForFunction() {
      if (abbruch === 'Titel') throw fehler;
    },
    async evaluate(fn) { return /__KEIM/.test(fn) && zaehlt ? laden(eigene()).keim : 0; },
  };
  mock.method(chromium, 'launch', async () => ({
    async newContext() {
      if (abbruch === 'Kontext') throw fehler;
      return { newPage: async () => page };
    },
    async close() {
      await new Promise((resolve) => setImmediate(resolve));
      schliessen++;
      if (abbruch === 'Kontext') throw new Error('Chromium schon beendet');
    },
  }));

  for (abbruch of ['Titel', 'Kontext', 'Fahrt']) {
    schliessen = 0;
    // Bei „Fahrt“ meldet die Seite nach dem Losfahren weiter Zustand 0. Auch dieser späte Fehler zählt.
    await assert.rejects(oeffne({ docs, hud: true }), abbruch === 'Fahrt' ? /Die Fahrt startet nicht/ : (e) => e === fehler);
    assert.equal(schliessen, 1, abbruch + ' muss vor der Fehlermeldung den Browser schließen');
  }
  abbruch = null;
  schliessen = 0;
  skripte.length = 0;
  const s = await oeffne({ docs, hud: true, fahrt: false });
  assert.equal(schliessen, 0, 'Nach dem Start gehört der Browser dem Aufrufer');

  // Neu geladen würfelt die Seite anders, sonst bekäme ihr Tab dieselbe Kennung (main/tabs.js) und verlöre den alten Stream.
  // Die Startscripte merken sich dafür nichts in der Seite: Von file:// ist der Speicher in Chromium sonst nach dem Neuladen
  // oft leer, und der ganze Spielstand fehlt (30.12.2026, im Dauertest nach 40 Minuten), WebKit vergisst den Namen des Fensters
  const erst = laden(eigene());
  const frisch = laden(eigene());
  assert.equal(erst.wuerfe, frisch.wuerfe, 'jede neue Probe beginnt mit demselben Zufall');
  await s.neuLaden();
  const zweit = laden(eigene());
  await s.neuLaden();
  const dritt = laden(eigene());
  assert.equal(new Set([erst, zweit, dritt].map((l) => l.wuerfe)).size, 3, 'neu geladen würfelt die Seite jedes Mal anders');
  // In welcher Reihenfolge der Browser die Startscripte ausführt, legt Playwright nicht fest
  assert.equal(laden(eigene().reverse()).wuerfe, dritt.wuerfe, 'auch in umgekehrter Reihenfolge derselbe Zufall');
  zaehlt = false; // (ab hier würfelt die Seite wie vorher)
  await assert.rejects(s.neuLaden(), /würfelt wie die alte/);

  await s.zu();
  assert.equal(schliessen, 1);

  // WebKit braucht einen gleichbleibenden Ursprung auch nach dem Neuladen. Lediglich den
  // eigenen Server erlauben, keine beliebigen Abrufe ins Netz oder an andere lokale Ports.
  writeFileSync(join(docs, 'index.html'), 'Spielseite');
  writeFileSync(join(docs, 'game.js'), 'Spiel');
  writeFileSync(join(docs, 'mitbringsel.webp'), 'Bild');
  mock.method(webkit, 'launch', () => chromium.launch());
  let url;
  let route;
  const events = {};
  page.on = (name, fn) => { events[name] = fn; };
  page.route = async (_, fn) => { route = fn; };
  page.goto = async (ziel) => {
    url = new URL(ziel);
    assert.equal(url.protocol, 'http:');
    assert.equal(url.hostname, '127.0.0.1');
    assert.equal(url.pathname, '/index.html');
    assert.ok(url.search.startsWith('?debug'));
    const abruf = (adresse) => route({ request: () => ({ url: () => adresse }), continue: () => true, abort: () => false });
    assert.equal(await abruf(url.href), true);
    assert.equal(await abruf('https://radio.example/'), false);
    assert.equal(await abruf('http://127.0.0.1:1/game.js'), false);
    assert.equal(await (await fetch(url)).text(), 'Spielseite');
    const js = await fetch(new URL('game.js?v=1', url));
    assert.equal(js.headers.get('content-type'), 'text/javascript');
    assert.equal(await js.text(), 'Spiel');
    const bild = await fetch(new URL('mitbringsel.webp?v=1', url));
    assert.equal(bild.headers.get('content-type'), 'image/webp');
    assert.equal(await bild.text(), 'Bild');
    for (const pfad of ['/%', '/fehlt', '/..%2fdatei']) assert.equal((await fetch(url.origin + pfad)).status, 404);
  };
  const opt = { docs, browser: 'webkit', ohneNetz: true, hud: true, fahrt: false };
  abbruch = 'Titel';
  await assert.rejects(oeffne(opt), (e) => e === fehler);
  await assert.rejects(fetch(url), 'Server nach Fehlstart noch erreichbar');
  abbruch = null;
  const w = await oeffne(opt);
  try {
    events.pageerror(new Error('ResizeObserver loop completed with undelivered notifications.'));
    assert.equal(w.fehler.length, 0);
    events.pageerror({ message: 'Defekt', stack: 'start@' + url.origin + '/game.js?v=1:21:7' });
    events.pageerror(new Error('Script error.'));
    assert.match(w.fehler[0], /Defekt.*game\.js\?v=1:21:7/);
    assert.equal(w.fehler[1], 'Seitenfehler: Script error.');
    assert.equal(await (await fetch(url)).text(), 'Spielseite');
  } finally {
    await w.zu();
  }
  await assert.rejects(fetch(url), 'Server nach Ende noch erreichbar');
} finally {
  mock.restoreAll();
  rmSync(docs, { recursive: true, force: true });
}
console.log('Spielseite: Chromium bei drei Abbrüchen geschlossen und nach erfolgreichem Start übergeben, neu geladen mit anderem Zufall');
