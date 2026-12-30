// Ein fehlgeschlagener Start darf keinen Browser hinterlassen. Kein echter Browser im Node-Prüfstand.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mock } from 'node:test';
import vm from 'node:vm';
import { chromium } from 'playwright';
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
} finally {
  mock.restoreAll();
  rmSync(docs, { recursive: true, force: true });
}
console.log('Spielseite: Chromium bei drei Abbrüchen geschlossen und nach erfolgreichem Start übergeben, neu geladen mit anderem Zufall');
