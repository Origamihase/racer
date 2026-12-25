// Ein fehlgeschlagener Start darf keinen Browser hinterlassen. Kein echter Browser im Node-Prüfstand.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mock } from 'node:test';
import { chromium } from 'playwright';
import { oeffne } from './lib/spielseite.mjs';

const docs = mkdtempSync(join(tmpdir(), 'spielseite-'));
try {
  writeFileSync(join(docs, 'game.js'), '');
  const fehler = new Error('Titel nicht erreichbar');
  let schliessen = 0;
  let abbruch;
  const page = {
    on() {},
    async addInitScript() {},
    async goto() {},
    async waitForFunction() {
      if (abbruch === 'Titel') throw fehler;
    },
    async evaluate() { return 0; },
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
  await s.zu();
  assert.equal(schliessen, 1);
} finally {
  mock.restoreAll();
  rmSync(docs, { recursive: true, force: true });
}
console.log('Spielseite: Chromium bei drei Abbrüchen geschlossen und nach erfolgreichem Start übergeben');
