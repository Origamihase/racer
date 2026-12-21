// Zierden der Hauptbrunnen (brunnenpass.js ZIERDEN, gebaut in src/world/kit/brunnen-zier.js, besprochen in
// src/game/brunnentexte.js ZIER). Der Besitzer am 08.12.2026: „Sorge bitte für noch mehr Details und Varianz bei den
// Brunnen. Bau diese Details auch in die Beschreibungen bei BrunnenTV ein.“ Geprüft wird:
// - Jeder Ort trägt nur Zierden, die zu seiner Art passen, nie zwei, die sich stören (ZIER_PAAR), deutsche Schilder nur
//   in deutschsprachigen Orten; berühmte und besondere Brunnen bekommen nichts angedichtet; jede Zierde kommt auf der
//   Karte vor und ist bei der Probe mit lauter freien Entwürfen weit verbreitet. Jeder freie Entwurf hat Zierden.
// - Was BrunnenTV sagt, steht da: Zu jeder Zierde gibt es Grüße, die vor den Ruf passen, Chat und OMI; an jedem Ort mit
//   Zierden sind die Sätze über sie in den Listen der Folge (und machen dort einen guten Teil aus), an Orten ohne nicht.
// - Wo es steht: zwei Laternen an jedem Brunnen mit Laternen, Tafel und Schild auf dem Pflaster, nicht im Brunnen und
//   nicht auf Kübeln oder Bänken; die Tafel nennt den Namen, den BrunnenTV vorliest.
// - Valletta: der Tritonenbrunnen (drei Tritonen tragen die Schale) statt eines Neptuns, und die Texte sagen das.
import { places } from '../src/map/graph.js';
import { ZIERDEN, SPEIER, REAL, allPasses, passOf } from '../src/world/kit/brunnenpass.js';
import { SPECIAL } from '../src/world/kit/layout.js';
import { ZIER, ECHT, ART_EXTRA, zierKeys, folgeTexte, fuelle } from '../src/game/brunnentexte.js';
import { TV } from '../src/world/xxl/brunnentv.js';
import { VOICES } from '../src/data.js';
import { estimateSpeech } from '../src/speech.js';

const canvas = new Proxy({}, { get: (t, k) => (k === 'measureText' ? (x) => ({ width: String(x).length * 10 }) : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k.startsWith?.('create') ? () => ({ addColorStop() {} }) : k in t ? t[k] : () => {}), set: (t, k, v) => ((t[k] = v), true) });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => canvas, style: {} }) };
const { zierPlan, BECKEN, PLATZ } = await import('../src/world/kit/brunnen-zier.js');

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    if (fails <= 25) console.error('FEHLER: ' + msg);
  }
};
const room = (TV.gruss - TV.line - 0.3) / 1.35;
const OMI_MAX = 91;
const PAARE = [['gitter', 'poller'], ['tafel', 'trinkwasser'], ['gitter', 'blumen'], ['gitter', 'tafel'], ['gitter', 'trinkwasser'], ['masken', 'blumen']];
const DEUTSCH = new Set(['DE', 'AT', 'CH', 'LI', 'LU']);

// --- Verteilung -----------------------------------------------------------------------------------------------------
const count = {};
const muster = {};
let mit = 0;
for (const p of places) {
  const pass = passOf(p);
  const z = pass.zier ?? [];
  // Unabhängig vom wachsenden Vorbildkatalog auch eine ganze Karte freier Entwürfe prüfen.
  const frei = passOf({ ...p, key: 'Entwurf ' + p.key });
  for (const k of frei.zier) {
    ok(ZIERDEN[k].kinds.includes(frei.kind), p.name + ' (Entwurf): falsche Zierde ' + k);
    muster[k] = (muster[k] ?? 0) + 1;
  }
  if (z.length) mit++;
  for (const k of z) count[k] = (count[k] ?? 0) + 1;
  ok(new Set(z).size === z.length, `${p.name}: eine Zierde doppelt`);
  for (const k of z) {
    ok(ZIERDEN[k], `${p.name}: unbekannte Zierde ${k}`);
    ok(ZIERDEN[k]?.kinds.includes(pass.kind), `${p.name}: ${k} passt nicht an ${pass.kind}`);
    if (ZIERDEN[k]?.de) ok(DEUTSCH.has(p.cc ?? 'DE'), `${p.name}: deutsches Schild „Kein Trinkwasser“ im Ausland (${p.cc})`);
    ok(BECKEN[pass.kind] || PLATZ[pass.kind], `${p.name}: ${pass.kind} hat keinen Platz für Zierden`);
  }
  for (const [a, b] of PAARE) ok(!(z.includes(a) && z.includes(b)), `${p.name}: ${a} und ${b} zusammen`);
  if (REAL[p.key] || SPECIAL[p.key]) {
    ok(!z.length, `${p.name}: berühmter Brunnen mit erfundenen Zierden ${z.join(', ')}`);
    ok(!pass.form?.speier || pass.form.speier === 'rohr', `${p.name}: berühmter Brunnen mit erfundenen Speiern`);
  }
  if (pass.form?.speier) ok(SPEIER.includes(pass.form.speier), `${p.name}: unbekannter Speier`);
}
for (const k of Object.keys(ZIERDEN)) ok(count[k] > 0, `Zierde ${k} kommt auf der Karte nicht vor`);
for (const k of Object.keys(ZIERDEN)) ok((muster[k] ?? 0) >= 20, `Zierde ${k} nur an ${muster[k] ?? 0} von ${places.length} Entwürfen`);
const freie = places.filter((p) => !REAL[p.key] && !SPECIAL[p.key]);
ok(mit === freie.length, `nur ${mit} von ${freie.length} freien Entwürfen haben Zierden`);

// --- Texte ------------------------------------------------------------------------------------------------------------
for (const k of [...Object.keys(ZIERDEN), 'speierLoewe', 'speierMessing', 'achteck']) {
  const t = ZIER[k];
  ok(t && t.mega.length >= 1 && t.chat.length >= 2 && t.omi.length >= 1, `Zierde ${k}: zu wenige Sätze`);
}
const anteil = { mega: [], omi: [] };
for (const p of places) {
  const pass = passOf(p);
  const T = folgeTexte(p);
  const keys = zierKeys(pass);
  ok(JSON.stringify(T.zier) === JSON.stringify(keys), `${p.name}: Zierden der Texte ${T.zier} ≠ Pass ${keys}`);
  for (const k of keys) {
    const fit = ZIER[k].mega.map((l) => fuelle(l, T, 7)).filter((l) => estimateSpeech(l, VOICES.adam.rate) <= room);
    ok(fit.length >= 1, `${p.name}: kein Gruß über ${k} passt vor den Ruf`);
    for (const l of ZIER[k].omi.map((x) => fuelle(x, T, '9.999'))) ok(l.length <= OMI_MAX, `${p.name}: OMI-Satz mit ${l.length} Zeichen: „${l}“`);
    for (const part of ['mega', 'chat', 'omi']) ok(ZIER[k][part].every((l) => T[part].includes(l)), `${p.name}: Sätze über ${k} (${part}) fehlen in der Folge`);
  }
  // nichts über Zierden, die der Brunnen nicht hat
  const fremd = Object.keys(ZIER).filter((k) => !keys.includes(k));
  for (const k of fremd) for (const part of ['mega', 'chat', 'omi']) ok(!ZIER[k][part].some((l) => T[part].includes(l) && !keys.some((o) => ZIER[o][part].includes(l))), `${p.name}: spricht über ${k}, das nicht dasteht`);
  if (keys.length) {
    for (const part of ['mega', 'omi']) {
      const own = new Set(keys.flatMap((k) => ZIER[k][part]));
      anteil[part].push(T[part].filter((l) => own.has(l)).length / T[part].length);
    }
  }
}
for (const part of ['mega', 'omi']) {
  const m = anteil[part].reduce((a, b) => a + b, 0) / anteil[part].length;
  ok(m > 0.3 && m < 0.65, `Sätze über Zierden machen im Mittel ${(m * 100).toFixed(0)} % der ${part}-Liste aus`);
}

// --- Plätze -----------------------------------------------------------------------------------------------------------
for (const p of places) {
  const pass = passOf(p);
  const z = pass.zier ?? [];
  const plan = zierPlan(pass);
  if (z.includes('laternen')) ok(plan.lamps.length === 2, `${p.name}: ${plan.lamps.length} Laternen statt zwei („Zwei Laternen stehen am Brunnen“)`);
  if (z.includes('tafel') || z.includes('trinkwasser')) {
    ok(plan.sign, `${p.name}: kein Platz für Tafel oder Schild`);
    if (plan.sign) {
      const [x, zz] = plan.sign;
      const r = Math.hypot(x, zz);
      const B = BECKEN[pass.kind];
      const P = PLATZ[pass.kind];
      const edge = B ? B.edge : P.edge;
      const pave = B ? B.pave : P.pave;
      ok(zz > 0, `${p.name}: Tafel/Schild hinter dem Brunnen`);
      if (pass.kind !== 'fountainTrough') ok(r > edge + 0.25 && r < pave, `${p.name}: Tafel/Schild bei r = ${r.toFixed(2)} (Brunnen bis ${edge}, Pflaster bis ${pave})`);
    }
  }
  if (z.includes('tafel')) ok(!!pass.name, `${p.name}: Tafel ohne Namen`);
}

// --- Valletta: der Tritonenbrunnen ------------------------------------------------------------------------------------
{
  const v = places.find((p) => p.key === 'Valletta');
  const pass = passOf(v);
  ok(pass.extra === 'tritonen' && pass.fig === null && pass.name === 'Tritonenbrunnen', 'Valletta: kein Tritonenbrunnen im Pass');
  const T = folgeTexte(v);
  const alle = [...T.mega, ...T.chat, ...T.omi].join(' ');
  ok(!/Neptun|Dreizack|Meeresgott/.test(alle), 'Valletta: die Texte sprechen noch von Neptun und Dreizack');
  ok(ART_EXTRA.tritonen.omi.every((l) => T.omi.includes(l)) && ECHT.Valletta.omi.some((l) => /Tritonen/.test(l)), 'Valletta: OMI spricht nicht über die Tritonen');
  ok(!/Schale zu Schale|Schale über Schale/.test(alle), 'Valletta: Sätze des Schalenbrunnens am Tritonenbrunnen');
}
ok([...allPasses().values()].some((p) => p.form?.oct && p.kind === 'fountainBowls'), 'kein achteckiger Schalenbrunnen');

if (fails) {
  console.error(`✗ ${fails} von ${checks} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
console.log(`Zierden: ${mit} von ${places.length} Orten, ${Object.entries(count).map(([k, n]) => `${k} ${n}`).join(', ')}`);
console.log(`✓ ${checks} Prüfungen`);
