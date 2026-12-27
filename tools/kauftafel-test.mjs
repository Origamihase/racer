// Das Menü beim Mitleidskauf auf dem Schirm (ui/kauftafel.js) mit dem echten HUD: node tools/kauftafel-test.mjs
// (was zur Wahl steht und wie der Chat abstimmt: tools/kaufwahl-test.mjs, Tasten und Antippen im Browser: tools/klick-probe.mjs)
//
//   1. In jedem Bild vom Tastendruck bis zum Aussteigen stehen da: jede Ware mit Namen, Preis und Bild, wie viel Prozent des
//      Chats sie wollen, was der Chat will, was markiert ist und welche Taste was tut. Nirgends ein Buchstabe oder eine Nummer
//      statt des Namens (der Eigentümer, 26.12.2026: „nenn es bitte nicht im Spiel so, sondern beim Namen“).
//   2. Ein Klick auf eine Ware nimmt genau sie. Ist entschieden, tut er nichts mehr. Bis dahin sieht keine Ware ausgesucht aus, auch
//      der Wunsch des Chats nicht. Wie lange noch Zeit ist, steht unten, und zum Schluss auch, dass Mini Adam sonst nichts kauft
//      (der Eigentümer, 27.12.2026: „Wenn beim Mitleidskauf nichts gewählt wird, wird auch nichts gekauft“).
//   3. Jedes Ding, das im Menü stehen kann, hat auf docs/mitbringsel.webp ein Bild, und es zeigt das Modell von heute.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { abschnitt, druck, neben } from './lib/parkluecke.mjs';
import { Knoten, installHud } from './lib/fakedom.mjs';
import { gleich, mass, menueDinge } from './lib/mitbringsel-mass.mjs';
import { places } from '../src/map/graph.js';
import { buchtOf } from '../src/world/xxl/plan.js';
import { buildMitbringsel } from '../src/models/mitbringsel.js';
import { MARKT } from '../src/game/gags.js';
import { WAHL } from '../src/game/kaufwahl.js';
import { fmtCent } from '../src/util.js';
import { bildLage } from '../src/ui/kaufbilder.js';

installHud();
/** (das kleine DOM merkt sich keine Lauscher, hier braucht es den Klick) */
Knoten.prototype.addEventListener = function (art, f) {
  (this.lauscher ??= {})[art] = f;
};
const klick = (b) => b.lauscher.click();
const { UI } = await import('../src/ui/ui.js');

// --- 1. und 2. In der Szene -----------------------------------------------------------------------------------------------
const LAEUFE = [
  // [Ort, Laden, Gerät, was der Spieler tut: 'gegen' und 'fuer' klicken, wenn der Chat abgestimmt hat, 'spaet' kurz bevor die Zeit um ist, 'nie']
  ['Berlin', 'shopVeg', { device: 'keyboard' }, 'gegen'],
  ['Berlin', MARKT, { device: 'keyboard' }, 'fuer'],
  ['Frankfurt am Main', MARKT, { device: 'gamepad' }, 'spaet'],
  ['Gelnhausen', 'shopCafe', { touchUI: true, device: 'touch' }, 'gegen'],
  ['Fulda', 'shopPizza', { touchUI: true, device: 'touch' }, 'spaet'],
  ['Berlin', 'shopVeg', { device: 'keyboard' }, 'nie'],
  ['Frankfurt am Main', MARKT, { device: 'gamepad' }, 'nie'],
  ['Gelnhausen', 'shopCafe', { touchUI: true, device: 'touch' }, 'nie'],
  // (für 2 € gibt es dort nur eine Sache, am Scambetrugsstand immer)
  ['Berlin', 'shopVeg', { device: 'keyboard' }, 'fuer', 2],
  ['Berlin', 'shopVeg', { device: 'keyboard' }, 'nie', 2],
  ['Leipzig', 'scambetrug', { touchUI: true, device: 'touch' }, 'fuer', 100],
];
let bilder = 0;
for (const [key, laden, geraet, tut, money = 100] of LAEUFE) {
  const wo = `${key}, ${laden}, ${geraet.device}, ${tut}`;
  const sec = abschnitt(places.find((p) => p.key === key), false);
  const b = buchtOf(sec);
  const S = neben(sec, { markt: { huetten: [{}], laden }, items: [] }, (b.s0 + b.s1) / 2, 9, { seed: 5, money });
  const { g } = S;
  Object.assign(g, geraet);
  const app = document.createElement('div');
  const hud = new UI(app);
  const tafel = hud.kauftafel;
  const an = () => !tafel.el.classList.contains('hidden');
  tafel.onTipp = (i) => g.markt.waehle({ ding: i });
  g.markt.hinweis();
  assert.ok(!an() && druck(S) === 'einparken', wo);
  const { wahl: w, fahrt } = g.markt.run;
  // Eine einzige Ware: Niemand stimmt ab, die Bedenkzeit läuft gleich (kaufwahl.js einzeln)
  const einzeln = w.auswahl.length === 1;
  assert.equal(einzeln, laden === 'scambetrug' || money === 2, `${wo}: ${w.dinge.map((d) => d.name)}`);
  const saetze = new Set();
  let geklickt = false;
  let umgesehen = false;
  let ab = null;
  let fertig = null; // seit wann der Wunsch des Chats feststeht
  for (let i = 0; i < 90 * 20 && g.markt.run; i++) {
    S.step(0.05);
    const T = g.markt.tafel();
    tafel.update(T);
    assert.equal(an(), !!T, `${wo}: Menü ${an() ? 'steht noch' : 'fehlt'} in der Phase ${g.markt.run?.phase}`);
    assert.equal(tafel.hud.classList.contains('kg-an'), !!T);
    if (!T) continue;
    ab ??= g.markt.run.phase;
    bilder++;
    const text = tafel.el.textContent;
    assert.ok(!/undefined|NaN|null|Produkt|Artikel \d|\b[ABC]\b/.test(text), `${wo}: ${text}`);
    const zeilen = tafel.waren.filter((x) => !x.b.hidden);
    assert.equal(zeilen.length, T.dinge.length, wo);
    assert.deepEqual([tafel.el.classList.contains('allein'), tafel.frage.textContent], [einzeln, einzeln ? 'Soll er das kaufen?' : 'Was soll es werden?'], wo);
    for (const [k, z] of zeilen.entries()) {
      const d = T.dinge[k];
      assert.deepEqual([z.name.textContent, z.preis.textContent], [d.name, fmtCent(d.preis)], wo);
      assert.ok(!z.bild.hidden && z.bild.style.backgroundImage === bildLage(d.ding).backgroundImage && z.bild.style.backgroundPosition === bildLage(d.ding).backgroundPosition, `${wo}: ${d.name} ohne Bild`);
      assert.equal(z.stand.textContent + z.zusatz.textContent, einzeln ? '' : !T.stand ? 'Noch keine Stimme' : `${T.stand[k]} %${k === T.favorit ? ' · Wunsch des Chats' : ' vom Chat'}`);
      assert.deepEqual([z.b.classList.contains('zeiger'), z.b.classList.contains('liebling')], [k === T.zeiger, k === T.favorit], wo);
    }
    const [wort, unten] = [tafel.wort.textContent, tafel.losText.textContent];
    saetze.add(wort);
    // Der Chat hat entschieden: Was er will, steht da, solange der Spieler nichts anderes genommen hat und danach
    if (T.favorit !== null) assert.ok(wort.includes(T.dinge[T.favorit].name), `${wo}: ${wort}`);
    // (wer mit den Tasten aussucht, liest bis zum Schluss, welche davon nimmt)
    if (T.rest !== null && T.rest <= WAHL.knapp) assert.match(unten, T.zeiger !== null && !geraet.touchUI ? /^Noch \d s · E nimmt, sonst nichts$/ : /^Noch \d s, sonst kauft er nichts$/, wo);
    else if (!T.entschieden && !T.fest) assert.ok(einzeln ? (geraet.touchUI ? /Tippe die Ware an$/ : /↓ markiert · E nimmt$/).test(unten) : geraet.touchUI ? /Tippe (an|eine Ware an)/.test(unten) : geraet.device === 'gamepad' ? /(Steuerkreuz|✚) sucht aus · \S+ nimmt/.test(unten) : /↑ ↓ sucht aus · E nimmt/.test(unten), `${wo}: ${unten}`);
    if (T.rest !== null) fertig ??= g.t;
    // Solange der Spieler nichts ausgesucht hat, sieht keine Ware ausgesucht aus, auch der Wunsch des Chats nicht
    if (!umgesehen && !geklickt) assert.ok(T.zeiger === null && zeilen.every((z) => !z.b.classList.contains('zeiger') && z.b.getAttribute('aria-pressed') !== 'true') && !tafel.el.classList.contains('gegen'), `${wo}: Von selbst markiert: ${T.dinge[T.zeiger]?.name}`);
    // Wie viele Sekunden noch, steht da und als Balken daneben, aber erst, wenn der Chat abgestimmt hat, und nur bis zur Wahl
    const noch = /^Noch (\d+) s\b/.exec(unten)?.[1];
    assert.ok(T.rest === null ? noch === undefined : Number(noch) === Math.ceil(T.rest) && tafel.balken.style.transform === `scaleX(${T.rest / WAHL.bedenkzeit})`, `${wo}: ${unten} bei ${T.rest} s`);
    assert.equal(tafel.el.classList.contains('wartet'), T.rest !== null && !T.entschieden && !T.fest);
    // Vor der Entscheidung droht das Menü nicht mit der Enttäuschung, auch wenn schon eine andere Ware markiert ist
    if (!T.entschieden) assert.ok(!/enttäuscht/.test(text) && (einzeln ? wort === (geklickt ? `Deine Wahl: ${T.dinge[0].name}` : money === 2 ? 'Für mehr reicht das Geld gerade nicht.' : 'Etwas anderes gibt es hier nicht.') : T.favorit === null || wort === `Der Chat will: ${T.dinge[T.favorit].name}`), `${wo}: ${text}`);
    if (tut === 'gegen' && !umgesehen && fertig !== null) {
      umgesehen = true;
      for (let k = 0; k < 2 && !g.markt.tafel().gegen; k++) g.markt.waehle({ schritt: 1 });
      assert.ok(g.markt.tafel().gegen, `${wo}: Der Pfeil markiert keine andere Ware`);
    }
    if (tut !== 'nie' && !geklickt && fertig !== null && g.t - fertig > { spaet: WAHL.bedenkzeit - 1, gegen: WAHL.bedenkzeit - 3, fuer: 2 }[tut]) {
      geklickt = true;
      const k = tut === 'gegen' ? (w.favorit + 1) % w.auswahl.length : w.favorit ?? 0;
      klick(zeilen[k].b);
      assert.ok(w.fest && w.zeiger === k, `${wo}: Der Klick auf ${w.dinge[k].name} zählt nicht`);
    }
    if (T.entschieden) {
      assert.equal(tafel.el.classList.contains('gegen'), tut === 'gegen', wo);
      assert.ok(einzeln ? wort === `Deine Wahl: ${T.dinge[0].name}` : tut === 'gegen' ? /^Der Chat ist enttäuscht\. Er wollte: / .test(wort) : / wie der Chat es wollte!$/.test(wort), `${wo}: ${wort}`);
      const vor = w.zeiger;
      klick(zeilen[(vor + 1) % zeilen.length].b);
      assert.equal(w.zeiger, vor, `${wo}: Ein Klick nach der Entscheidung zählt noch`);
    }
  }
  assert.ok(!g.markt.run && !an() && fahrt && saetze.size === (tut === 'nie' ? 2 : 3) - einzeln, `${wo}: ${[...saetze]}`);
  assert.equal(S.log.zahlungen, tut === 'nie' ? 0 : 1, wo);
  assert.equal(ab, 'wahl', `${wo}: Das Menü kommt schon in der Phase ${ab}`);
  hud.reset?.();
  assert.ok(!an());
}

// --- 3. Die Bilder --------------------------------------------------------------------------------------------------------
const masse = JSON.parse(readFileSync(new URL('./lib/mitbringsel-mass.json', import.meta.url), 'utf8'));
const dinge = menueDinge();
const NEU = 'node tools/mitbringsel-bilder.mjs zeichnet die Bilder neu';
const orte = new Set();
/** Das Modell, wie das Spiel es baut: Pommes und Blumen liegen nach einer eigenen, festen Folge (zufall.js folge), jedes Mal
    gleich. Nur die Rüttel-Probe verschiebt auch sie, dann läge jede Pommes anders als auf dem Bild. */
const wieImSpiel = (ding) => {
  const vor = globalThis.__RUETTEL;
  delete globalThis.__RUETTEL;
  try {
    return buildMitbringsel(ding);
  } finally {
    if (vor !== undefined) globalThis.__RUETTEL = vor;
  }
};
for (const ding of dinge) {
  const lage = bildLage(ding);
  assert.ok(lage, `„${ding}“ hat kein Bild im Menü: ${NEU}`);
  orte.add(lage.backgroundPosition);
  const heute = mass(wieImSpiel(ding));
  assert.ok(gleich(heute, masse[ding] ?? []), `„${ding}“ sieht anders aus als auf seinem Bild (${heute} statt ${masse[ding]}): ${NEU}`);
}
assert.equal(orte.size, dinge.length, 'Zwei Dinge zeigen dasselbe Bild');
assert.deepEqual(Object.keys(masse), dinge, `Auf dem Bogen liegt etwas anderes als im Spiel: ${NEU}`);
const [, datei, stand] = /url\((.+)\?v=(\w+)\)/.exec(bildLage(dinge[0]).backgroundImage);
const webp = readFileSync(new URL(`../docs/${datei}`, import.meta.url));
assert.equal(createHash('sha256').update(webp).digest('hex').slice(0, 8), stand, `docs/${datei} ist nicht der Bogen aus src/ui/kaufbilder.js: ${NEU}`);
assert.equal(webp.toString('latin1', 8, 12), 'WEBP');

console.log(`${LAEUFE.length} Einkäufe mit Menü in ${bilder} Bildern, ${dinge.length} Dinge mit Bild (${Math.round(webp.length / 1024)} KB)`);
