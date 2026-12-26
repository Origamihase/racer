// Wird eine Kugel durch eine andere Wahl, das Guthaben oder schnelleres Kurbeln beeinflusst?
// Vergleich an echten Runden. Danach die Wahrscheinlichkeiten unabhängig aus 60.000 Ziehfolgen.
import assert from 'node:assert/strict';
import { mulberry32 } from '../src/util.js';
import { VORRAT, ziehfolge, mischeKugeln } from '../src/game/kaugummivorrat.js';
import { KG_WETTEN, KG_KAPUTT, antwort, chatAnteil, farbwort } from '../src/game/kaugummiwetten.js';
import { runde } from './lib/kaugummirunde.mjs';

const farben = Object.keys(VORRAT);
assert.deepEqual(farben.map((f) => farbwort(f)), ['roter', 'weißer', 'gelber', 'grüner', 'blauer', 'oranger', 'rosa']);
assert.deepEqual(new Set(KG_WETTEN.filter((w) => !w.original).map((w) => w.farbe)), new Set(farben));
assert.equal(KG_WETTEN[0].frage, 'Mini Adam zieht fünf Kaugummis. Ist ein roter dabei?');
const bild = mischeKugeln(mulberry32(31));
assert.equal(bild.length, 45);
for (const f of farben) assert.equal(bild.filter((x) => x === f).length, VORRAT[f]);

for (const w of [...KG_WETTEN, KG_KAPUTT]) {
  const prozente = new Set();
  for (let seed = 1; seed <= 30; seed++) {
    let referenz;
    for (const [tipp, hz, schnell, money] of [[null, 30, false, 50], ['ja', 12, true, 3], ['nein', 60, false, 100], ['ja', 24, false, 250], ['nein', 25, true, 10]]) {
      const H = runde(w.nr, { wette: w, name: w.kaputt ? 'Alsfeld' : undefined, seed, money });
      const R = H.kg.press();
      const vorher = JSON.stringify(R.folge);
      H.step(1.75, undefined, 1 / hz);
      if (tipp) assert.ok(H.kg.tippe(tipp));
      H.step(25, () => schnell, 1 / hz);
      assert.ok(R.ergebnis && !H.kg.run);
      assert.equal(JSON.stringify(R.folge), vorher);
      const stand = [R.schale.map((c) => c.farben), R.z, R.glaubt, R.ergebnis, R.kosten];
      if (!referenz) referenz = stand;
      assert.deepEqual(stand, referenz);
      if (!w.kaputt) assert.deepEqual(stand[0], JSON.parse(vorher).slice(0, R.z.n));
      assert.equal(H.log.donate.length, Number(tipp === R.ergebnis));
      assert.equal(H.log.donate[0]?.v || 0, tipp === R.ergebnis ? w[tipp] : 0);
      prozente.add(R.glaubt);
    }
  }
  assert.ok(prozente.size > 1);
}

// Vollständig ziehen, auch nach der ersten Entscheidung. Stimmt das Ergebnis am Schluss noch?
const rnd = mulberry32(123456), chat = mulberry32(45678);
const anzahl = 60000;
const treffer = KG_WETTEN.map(() => 0), bezahlt = KG_WETTEN.map(() => 0);
const gesamt = Object.fromEntries(farben.map((f) => [f, 0]));
let kugeln = 0, leer = 0, doppelt = 0;
for (let i = 0; i < anzahl; i++) {
  const folge = ziehfolge(rnd);
  assert.equal(folge.length, 20);
  const z = { n: 0, farben: {}, scam: 0 };
  const stimmen = KG_WETTEN.map(() => null);
  for (const zug of folge) {
    z.n++;
    if (!zug.length) {
      z.scam++;
      leer++;
    }
    if (zug.length === 2) doppelt++;
    for (const f of zug) {
      z.farben[f] = (z.farben[f] || 0) + 1;
      assert.ok(z.farben[f] <= VORRAT[f]);
      gesamt[f]++;
      kugeln++;
    }
    for (const [j, w] of KG_WETTEN.entries()) {
      if (z.n > w.n) continue;
      if (stimmen[j] === null) {
        stimmen[j] = antwort(w, z);
        if (stimmen[j]) bezahlt[j] += z.n;
      }
      if (z.n === w.n) {
        const stimmt = w.farbe ? (z.farben[w.farbe] || 0) >= w.soll : z.scam >= 1;
        assert.equal(stimmen[j], stimmt ? 'ja' : 'nein');
        if (stimmt) treffer[j]++;
      }
    }
  }
}
assert.ok(Math.abs(leer / (20 * anzahl) - 0.035) < 0.001);
assert.ok(Math.abs(doppelt / (20 * anzahl) - 0.03) < 0.001);
for (const f of farben) assert.ok(Math.abs(gesamt[f] / kugeln - VORRAT[f] / 45) < 0.002);
// Regulärer Halt, genug Geld. Je 80 % normale und 20 % historische Wetten, ohne Alsfeld.
const werte = [0, 0, 0, 0];
for (const [i, w] of KG_WETTEN.entries()) {
  const faktor = (w.original ? 0.2 : 0.8) / KG_WETTEN.filter((x) => x.original === w.original).length;
  const p = treffer[i] / anzahl;
  assert.ok(Math.abs(p - w.p) < 0.009);
  if (!w.original) assert.ok(w.p >= 0.35 && w.p <= 0.65);
  const anteile = Array.from({ length: 1000 }, () => chatAnteil(w, chat));
  assert.ok(anteile.every((x) => x > 0 && x < 100 && x !== 50));
  if (!w.original) assert.ok(Math.min(...anteile) < 50 && Math.max(...anteile) > 50);
  const ja = w.ja * p, nein = w.nein * (1 - p), kosten = bezahlt[i] / anzahl / 10;
  for (const [j, g] of [ja, nein, w.p >= 0.5 ? ja : nein, Math.max(ja, nein)].entries()) werte[j] += (g - kosten) * faktor;
}
assert.ok(Math.max(werte[0], werte[1]) <= werte[2] + 0.05 && werte[3] < 5);
console.log('Netto je Halt bei Ja, Nein, wahrscheinlicherer Farbe und höchstem Erwartungswert (Euro)', werte.map((x) => x.toFixed(2)));
console.log('farbwette-test: 2700 Runden und', anzahl, 'vollständige Ziehfolgen, leer', leer, 'doppelt', doppelt);
