// Ein fehlgeschlagener Start darf keinen Browser hinterlassen. Kein echter Browser im Node-Prüfstand.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mock } from 'node:test';
import vm from 'node:vm';
import { chromium } from 'playwright';
import { oeffne } from './lib/spielseite.mjs';

const docs = mkdtempSync(join(tmpdir(), 'spielseite-'));
try {
  writeFileSync(join(docs, 'game.js'), '');
  const fehler = new Error('Titel nicht erreichbar');
  let schliessen = 0;
  let abbruch;
  let vorab;
  let ladung = 0;
  const page = {
    on() {},
    async addInitScript(...skript) { vorab ??= skript; },
    async reload() {},
    async goto() {},
    async waitForFunction() {
      if (abbruch === 'Titel') throw fehler;
    },
    async evaluate(fn) { return /__LADUNG/.test(fn) ? ladung++ : 0; },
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
  const s = await oeffne({ docs, hud: true, fahrt: false });
  assert.equal(schliessen, 0, 'Nach dem Start gehört der Browser dem Aufrufer');

  // Neu geladen würfelt die Seite anders, sonst bekäme ihr Tab dieselbe Kennung (main/tabs.js) und verlöre den alten Stream –
  // auch wenn der sessionStorage dabei leer wird (29.12.2026, im Dauertest auf einem ausgelasteten Rechner)
  const fach = () => {
    const m = new Map();
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)) };
  };
  const laden = (localStorage, sessionStorage) => {
    const seite = { localStorage, sessionStorage, performance: { now: () => 0, mark() {} }, setTimeout() {}, clearTimeout() {}, setInterval() {}, clearInterval() {} };
    seite.window = seite;
    vm.runInNewContext(`(${vorab[0]})(${JSON.stringify(vorab[1])})`, seite);
    return vm.runInNewContext('Array.from({ length: 10 }, Math.random).join()', seite);
  };
  const lokal = fach();
  const sitzung = fach();
  const [erst, zweit, dritt] = [laden(lokal, sitzung), laden(lokal, sitzung), laden(lokal, fach())];
  assert.equal(new Set([erst, zweit, dritt]).size, 3, 'neu geladen würfelt die Seite jedes Mal anders, auch mit leerem sessionStorage');
  assert.equal(laden(fach(), fach()), erst, 'jede neue Probe beginnt mit demselben Zufall');
  await s.neuLaden();
  page.evaluate = async () => 1; // (ab hier zählt die Seite nicht weiter)
  await assert.rejects(s.neuLaden(), /würfelt wie die alte/);

  await s.zu();
  assert.equal(schliessen, 1);
} finally {
  mock.restoreAll();
  rmSync(docs, { recursive: true, force: true });
}
console.log('Spielseite: Chromium bei drei Abbrüchen geschlossen und nach erfolgreichem Start übergeben, neu geladen mit anderem Zufall');
