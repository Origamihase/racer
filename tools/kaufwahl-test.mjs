// Das Menü beim Mitleidskauf (game/kaufwahl.js, game/marktkauf.js): node tools/kaufwahl-test.mjs
//
// Der Eigentümer, 26.12.2026: „Beim Mitleidskauf wird der Chat gefragt, was gekauft werden soll. Man sieht aber gar nicht, was
// zur Auswahl steht. … Man sieht für welches Produkt der Chat abstimmt, aber die letzte Wahl liegt beim Spieler. Wenn man
// etwas anderes wählt, als der Chat, wird aber der Chat enttäuscht und die Stimmung sinkt.“ Und: „nenn es bitte nicht im Spiel
// so [Produkt A, B und C], sondern beim Namen“.
//
//   1. Jede Ware hat einen Namen, wie er auf einem Schild stünde, im ersten Fall und ohne Artikel.
//   2. An jedem Ort mit eigenem Einkauf und an jedem Weihnachtsmarkt: Das Menü zeigt zwei oder drei bezahlbare Waren mit dem
//      Preis, der dann auch gebucht wird. Der Chat stimmt mit ihren Namen ab, jeder höchstens einmal, und die Prozente
//      passen zu seinen Zeilen. Vor dem Stillstand steht sein Wunsch fest.
//   3. Gekauft wird, was der Spieler nimmt. Nimmt er nichts, wartet der Wagen WAHL.bedenkzeit, dann gilt die markierte Ware.
//      Wer beim Einparken wählt, wartet keine Sekunde länger als ohne Menü.
//   4. Bekommt der Chat seinen Wunsch, zählt der Kauf wie BrunnenTV. Sonst sinkt die Stimmung, und er sagt, was er wollte.
//   5. Tasten und Tippen: hinauf, hinunter, nehmen, es sich anders überlegen, bis der Wagen steht.
//   6. Das Studio erklärt das Menü einmal je Stream. Die Zusammenstellung wechselt, das örtliche Stück ist immer dabei.
import assert from 'node:assert/strict';
import { abschnitt, druck, HALTE, neben } from './lib/parkluecke.mjs';
import { places } from '../src/map/graph.js';
import { buchtOf } from '../src/world/xxl/plan.js';
import { EINKAEUFE, MITLEID_FUER, MITLEID_GEGEN, warenname } from '../src/data-funde.js';
import { LADEN_ORTE, LADEN_SZENE } from '../src/data-platzladen.js';
import { MARKT_ORTE, MARKT_SZENE } from '../src/data-weihnachtsmarkt.js';
import { MARKT } from '../src/game/gags.js';
import { KAUF_TEXT, doppelt } from '../src/game/marktkauf.js';
import { STIMMZETTEL, WAHL, markiert, prozente, waehle } from '../src/game/kaufwahl.js';
import { mitStimme } from './lib/stimme.mjs';

// --- 1. Beim Namen genannt ------------------------------------------------------------------------------------------------
for (const e of EINKAEUFE) {
  const name = warenname(e);
  assert.ok(/^[\p{Lu}\d]/u.test(name) && !/^(Eine[nmr]?|Ein|Der|Die|Das|Den|Einmal) (?!Menge|Handvoll)/.test(name) && [...name].length <= 24, `„${e.t}“ heißt im Menü „${name}“`);
  // „einen lustigen Krimi“ kauft er, auf dem Schild steht „Lustiger Krimi“
  if (/^(einen|den) \p{Ll}/u.test(e.t) || /^einen \p{L}+(n|en) \p{Lu}/u.test(e.t)) assert.ok(e.name, `„${e.t}“ braucht einen eigenen Namen, abgeleitet hieße es „${name}“`);
}
for (const t of STIMMZETTEL) assert.ok(/\{[nt]\}/.test(t) && !/\d|\b[A-C]\b/.test(t), `So stimmt niemand ab: ${t}`);
assert.deepEqual(prozente([1, 1, 1]), [34, 33, 33]);

// --- Ein Einkauf ----------------------------------------------------------------------------------------------------------
const ort = (key, laden, seed, money = 100) => {
  const sec = abschnitt(places.find((p) => p.key === key), false);
  const b = buchtOf(sec);
  const [s, x] = HALTE(b)[seed % 5];
  const S = neben(sec, { markt: { huetten: [{}], laden } }, s, x, { money, seed });
  return { ...S, b, sec };
};
const schablone = (liste) => {
  const muster = liste.map((t) => new RegExp('^' + t.split(/\{[tnd]\}/).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+') + '$', 'u'));
  return (text) => muster.some((m) => m.test(text));
};
const [gegen, fuer] = [schablone(MITLEID_GEGEN.map((e) => e.t)), schablone(MITLEID_FUER.map((e) => e.t))];

/** Was der Spieler tut: gleich beim Einparken (rein), erst im Stand (steht) oder gar nichts. */
const SPIELER = {
  'nimmt gleich den Wunsch des Chats': { wann: 'rein', ding: (w) => w.favorit },
  'nimmt gleich etwas anderes': { wann: 'rein', ding: (w) => (w.favorit + 1) % w.auswahl.length },
  'nimmt im Stand den Wunsch des Chats': { wann: 'steht', ding: (w) => w.favorit },
  'nimmt im Stand etwas anderes': { wann: 'steht', ding: (w) => (w.favorit + w.auswahl.length - 1) % w.auswahl.length },
  'wählt nicht': { wann: null, ding: (w) => w.favorit },
};
const ARTEN = Object.keys(SPIELER);
const STAND = 2; // so lange überlegt er im Stand (Sekunden)

let anzahl = 0;
let solo = 0;
let fragen = 0;
const einstiege = new Set();
let dazu = -Infinity;

// Dieselbe Szene, dasselbe Sprechtempo und derselbe Haltepunkt. Die Dauer hängt auch vom
// Vorlesen von Zahlen ab (etwa bei der Currywurst), deshalb je Artikel mit und ohne Wahl.
function ohneWahl(key, laden, seed, e) {
  const { g, step } = ort(key, laden, seed);
  return mitStimme(({ spricht, takt }) => {
    spricht(g);
    g.markt.angebot = () => [e];
    g.markt.hinweis();
    assert.equal(druck({ g }), 'einparken');
    assert.equal(g.markt.tafel(), null, 'Ein Menü mit einer einzigen Ware');
    let aus;
    step(60, () => {
      takt();
      if (g.markt.run?.phase === 'ausparken') aus ??= g.t;
    });
    assert.ok(aus);
    return aus;
  });
}

/** Was Adam in diesem Ort wirklich gefunden hat. */
const vonHier = (key, laden) => (laden === MARKT ? EINKAEUFE.filter((e) => e.laden === MARKT && e.ort === key).map((e) => e.t) : LADEN_ORTE[key]?.laden === laden ? LADEN_ORTE[key].t : []);

function kaufe(key, laden, seed, money = 100) {
  const art = ARTEN[anzahl % ARTEN.length];
  const wo = `${key}, der Spieler ${art}`;
  const spieler = SPIELER[art];
  const mit = mitStimme(({ spricht, takt }) => {
    const { g, log, sec, step } = ort(key, laden, seed, money);
    const saetze = spricht(g);
    const angebot = g.markt.angebot(sec);
    if (!angebot.length) {
      assert.ok(!g.markt.press() && !g.markt.run);
      return;
    }
    const preise = new Map(angebot.map((e) => [e.t, g.gags.preisHoechstens(laden, e)]));
    const reden = laden === MARKT ? MARKT_SZENE : LADEN_SZENE;
    assert.ok(angebot.every((e) => reden[e.t] && preise.get(e.t) <= money));
    // (jedes zweite Mal ist das Menü in diesem Stream schon erklärt)
    g.markt.erklaert = !!(anzahl % 2);
    g.markt.hinweis();
    assert.equal(g.markt.tafel(), null);
    assert.equal(druck({ g }), 'einparken');
    const r = g.markt.run;
    const w = r.wahl;
    // Bei 1703 und 1704 begegnet derselbe Nick zweimal hintereinander.
    if (!anzahl && w) g.markt.n = 1702;
    const wann = {};
    const tafeln = [];
    let gewaehlt = false;
    step(70, () => {
      takt();
      const R = g.markt.run;
      if (!R) return;
      wann[R.phase] ??= R.phaseT;
      const T = g.markt.tafel();
      assert.equal(!!T, !!w && ['einparken', 'wahl', 'aus'].includes(R.phase), `${wo}: Menü in der Phase ${R.phase}`);
      if (T) tafeln.push({ ...T, t: g.t, chat: log.chat.length });
      if (!w || gewaehlt || !spieler.wann) return;
      if (spieler.wann === 'rein' ? g.t - r.t0 > 1 : R.phase === 'wahl' && g.t - R.phaseT > STAND) {
        gewaehlt = true;
        g.markt.waehle({ ding: spieler.ding(w) });
      }
    });
    assert.ok(wann.rede && wann.ausparken && wann.aus && !g.markt.run && !g.markt.tafel(), wo);
    assert.ok(g.money >= 0 && log.zahlungen === 1, wo);
    assert.ok(log.chat.every((a) => a.name !== 'Mini Adam'));
    const einladung = saetze.filter((s) => s.voice === 'adam' && s.von < wann.aus);
    const erklaert = log.studio.filter((z) => z.text === KAUF_TEXT.menue);
    if (!w) {
      solo++;
      assert.ok(angebot.length === 1 && !einladung.length && !erklaert.length && !log.klicks && !wann.wahl);
      return;
    }

    // Was zur Wahl steht: beim Namen genannt, bezahlbar, mit dem örtlichen Stück
    const namen = w.dinge.map((d) => d.name);
    assert.ok([2, 3].includes(namen.length) && new Set(namen).size === namen.length, `${wo}: ${namen}`);
    assert.deepEqual(namen, w.auswahl.map(warenname));
    assert.ok(w.auswahl.every((e, i) => preise.has(e.t) && w.dinge[i].preis > 0 && w.dinge[i].preis <= preise.get(e.t) && reden[e.t].ding === w.dinge[i].ding), `${wo}: ${JSON.stringify(w.dinge)}`);
    const damals = vonHier(key, laden).filter((t) => preise.has(t));
    assert.ok(!damals.length || w.auswahl.some((e) => damals.includes(e.t)), `${wo}: ${namen} ohne ${damals}`);

    // Wie der Chat abstimmt: Zeile für Zeile, und das Menü zählt mit
    const stimmen = w.stimmen.map((s) => ({ i: s.i, text: s.t, ...log.chat.find((c) => c.text === s.t) }));
    assert.ok(stimmen.length === (namen.length === 3 ? 6 : 5) && new Set(stimmen.map((s) => s.text)).size === stimmen.length, wo);
    for (const [k, s] of stimmen.entries()) {
      const e = w.auswahl[s.i];
      assert.ok(s.t && (s.text.includes(namen[s.i]) || s.text.includes(e.kurz ?? e.t)) && !/\b[ABC]\b|Produkt/.test(s.text), `${wo}: „${s.text}“ gilt ${namen[s.i]}`);
      assert.ok(s.text.length <= 60);
      if (k) {
        const abstand = s.t - stimmen[k - 1].t;
        assert.ok(abstand >= 0.5 && abstand <= WAHL.takt + 0.11, `${wo}: ${abstand} s zwischen zwei Stimmen`);
      }
    }
    const nicks = stimmen.map((s) => s.name.toLowerCase());
    assert.equal(new Set(nicks).size, stimmen.length, 'Zwei Stimmen vom selben Nick in ' + key + ' · ' + nicks.join(', '));
    const zahl = namen.map((_, i) => stimmen.filter((s) => s.i === i).length);
    for (const T of tafeln) {
      assert.deepEqual(T.dinge.map((d) => d.name), namen);
      assert.ok(T.stimmen ? T.stand.reduce((a, b) => a + b, 0) === 100 && T.stand.every((p) => p > 0) : T.stand === null, `${wo}: ${T.stand}`);
      if (T.favorit !== null) assert.ok(T.stimmen === stimmen.length && T.favorit === w.favorit);
    }
    const ende = tafeln.at(-1);
    for (const [i, p] of ende.stand.entries()) if (i !== w.favorit) assert.ok(zahl[w.favorit] > zahl[i] && ende.stand[w.favorit] >= p + 5, `${wo}: ${ende.stand} aus ${zahl}`);
    const fest = tafeln.find((T) => T.favorit !== null);
    assert.ok(fest.t <= r.t0 + r.fahrt.ein - WAHL.ergebnis + 0.1 && fest.t > stimmen.at(-1).t, `${wo}: Der Wunsch steht bei ${fest.t - r.t0} von ${r.fahrt.ein} s fest`);

    // Gekauft wird, was der Spieler nimmt, zum Preis aus dem Menü
    const i = spieler.ding(w);
    assert.equal(r.what, w.auswahl[i], `${wo}: Gekauft hat er ${r.what.t}`);
    assert.ok(Math.abs(money - g.money - w.dinge[i].preis) < 1e-9, `${wo}: bezahlt ${money - g.money} statt ${w.dinge[i].preis} €`);
    assert.ok(log.toast.some((a) => a.key === 'mitleid' && a.text.includes(': ' + (r.what.kurz ?? r.what.t) + ' ·')));
    assert.ok(ende.fest && ende.entschieden && ende.zeiger === i && ende.gegen === (i !== w.favorit) && ende.rest === null, wo);
    assert.equal(log.klicks, spieler.wann ? 1 : 0, wo);
    const stand = (wann.aus - (wann.wahl ?? wann.aus));
    const soll = { rein: 0, steht: STAND, null: WAHL.bedenkzeit }[spieler.wann];
    assert.ok(Math.abs(stand - soll) < 0.16, `${wo}: Der Wagen wartet ${stand.toFixed(2)} s auf die Wahl, nicht ${soll}`);
    if (wann.wahl) {
      const reste = tafeln.filter((T) => T.phase === 'wahl');
      assert.ok(reste.every((T, k) => T.zeiger !== null && T.rest <= WAHL.bedenkzeit && T.rest >= 0 && (!k || T.rest <= reste[k - 1].rest)) && Math.abs(reste[0].rest - WAHL.bedenkzeit) < 0.11);
    }

    // Die Stimmung: wie bei BrunnenTV oder enttäuscht
    const enttaeuscht = i !== w.favorit;
    assert.deepEqual(log.laune, enttaeuscht ? ['mitleidGegen', 'enttaeuscht'] : ['mitleid'], wo);
    const [boese, froh] = [gegen, fuer].map((f) => log.chat.filter((c) => f(c.text)));
    assert.ok(enttaeuscht ? boese.length >= 6 && !froh.length && boese.every((c) => c.t > wann.aus) : !boese.length && froh.length === 1, `${wo}: ${[...boese, ...froh].map((c) => c.text)}`);
    assert.ok(log.chat.every((c) => !/[{}]|undefined/.test(c.text)), wo);
    const wunsch = w.auswahl[w.favorit];
    const rand = log.toast.filter((a) => a.text.startsWith('💔'));
    assert.deepEqual(rand.map((a) => a.text), enttaeuscht ? ['💔 Der Chat wollte ' + (wunsch.kurz ?? wunsch.t)] : [], wo);
    assert.ok(rand.every((a) => [...a.text].length <= 62));

    // Gesprochen wird beim Einparken höchstens eins: wie das Menü geht, oder später Mini Adams Frage
    assert.equal(erklaert.length, anzahl % 2 ? 0 : 1, wo);
    assert.ok(einladung.length <= (anzahl % 2 ? 1 : 0), wo);
    assert.ok(!log.chat.some((c) => doppelt(c.text, einladung.map((s) => s.text))), `${wo}: Der Chat schreibt, was Mini Adam eben gesagt hat`);
    if (einladung.length) {
      fragen++;
      einstiege.add(einladung[0].text);
      assert.ok(einladung[0].ganz && einladung[0].bis < wann.rede);
    }
    anzahl++;
    return { ende: wann.ausparken - soll, artikel: r.what };
  });
  if (mit) {
    const delta = mit.ende - ohneWahl(key, laden, seed, mit.artikel);
    assert.ok(delta <= 1 + 1e-9, `${wo}: dauert ${delta} s länger`);
    dazu = Math.max(dazu, delta);
  }
}

const berlin = ort('Berlin', 'shopVeg', 1);
const amStand = berlin.g.markt.angebot(berlin.sec);
assert.ok(amStand.length > 1 && amStand.some((e) => e.t === 'eine Berliner Birne'), 'In Berlin gibt es keine Auswahl neben der Birne');

// Alle Orte mit festem Kauf und alle 33 Weihnachtsmärkte, auch bei kleinem Budget.
for (const [key, { laden }] of Object.entries(LADEN_ORTE)) {
  kaufe(key, laden, anzahl + solo);
  kaufe(key, laden, anzahl + solo, 3);
}
for (const key of Object.keys(MARKT_ORTE)) kaufe(key, MARKT, anzahl + solo);
assert.ok(anzahl > 30 && solo > 0 && fragen > 3);
assert.ok(einstiege.size >= 2);

// --- 5. Tasten und Tippen -------------------------------------------------------------------------------------------------
{
  const w = { auswahl: [1, 2, 3], favorit: 1, fertig: false, zeiger: null, fest: false };
  const tut = (was, zeiger, fest, neu = true) => {
    assert.equal(waehle(w, was), neu, JSON.stringify(was));
    assert.deepEqual([markiert(w), w.fest], [zeiger, fest], JSON.stringify(was));
  };
  tut({ nimm: true }, null, false, false); // noch nichts markiert
  tut({ schritt: 1 }, 0, false);
  tut({ schritt: -1 }, 2, false);
  tut({ schritt: 1 }, 0, false);
  tut({ nimm: true }, 0, true);
  tut({ nimm: true }, 0, true, false);
  tut({ schritt: 1 }, 1, false); // es sich anders überlegt
  tut({ ding: 2 }, 2, true);
  tut({ ding: 3 }, 2, true, false);
  Object.assign(w, { zeiger: null, fest: false, fertig: true });
  assert.equal(markiert(w), 1); // steht das Ergebnis fest, ist der Wunsch des Chats markiert
  tut({ schritt: 1 }, 2, false);
  Object.assign(w, { zeiger: null, fest: false });
  tut({ nimm: true }, 1, true);
}
// Hat Mini Adam den Chat gefragt, zitiert ihn danach niemand mit denselben Worten (Rüttel-Probe, 26.12.2026: erst sagte er
// „Ich lasse den Chat mal entscheiden.“, dann stand genau das noch einmal im Chat)
{
  const { g } = ort('Berlin', 'shopVeg', 2);
  g.markt.erklaert = true;
  g.markt.hinweis();
  druck({ g });
  const { run } = g.markt;
  const zitat = MITLEID_FUER.find((l) => l.t.includes('Ich lasse den Chat mal entscheiden.'));
  const jubel = MITLEID_FUER.find((l) => l.t.startsWith('Er hört auf uns'));
  g.markt.nimm(run.wahl.auswahl[run.wahl.favorit]);
  for (const [frage, soll] of [[null, zitat], ['Ich lasse den Chat mal entscheiden.', jubel]]) {
    run.gefragt = frage;
    assert.equal(g.markt.urteil((gilt) => [zitat, jubel].find(gilt)), soll.t);
  }
}
// Bis der Wagen steht, darf er wechseln. Danach steigt Mini Adam aus, und kein Druck ändert noch etwas
{
  const { g, log, step } = ort('Berlin', 'shopVeg', 2);
  g.markt.hinweis();
  druck({ g });
  const { run } = g.markt;
  const n = run.wahl.auswahl.length;
  step(1);
  g.markt.waehle({ ding: 0 });
  assert.ok(!run.what && g.markt.tafel().fest);
  step(1);
  g.markt.waehle({ ding: n - 1 });
  step(run.fahrt.ein);
  assert.equal(run.what, run.wahl.auswahl[n - 1]);
  const [klicks, tafel] = [log.klicks, g.markt.tafel()];
  g.markt.waehle({ ding: 0 });
  g.markt.waehle({ schritt: 1, nimm: true });
  assert.ok(log.klicks === klicks && run.what === run.wahl.auswahl[n - 1] && (!tafel || tafel.zeiger === n - 1));
}

// --- 6. Wechsel der Auswahl, Gewinnanteil der örtlichen Artikel und ein eigener Zufall -------------------------------------
let orte = 0;
for (const [key, laden] of [...Object.entries(LADEN_ORTE).map(([key, o]) => [key, o.laden]), ...Object.keys(MARKT_ORTE).map((key) => [key, MARKT])]) {
  const t = vonHier(key, laden);
  const { g, sec } = ort(key, laden, 11);
  const dinge = g.markt.angebot(sec);
  // In einem Laden gibt es nichts, was es nur anderswo gab. Am Weihnachtsmarkt stammt alles von einem Markt: Wo Adam mindestens
  // drei Dinge gefunden hat, gibt es nur die, sonst auch die von anderen Märkten.
  const nurHier = laden !== MARKT || t.length > 2;
  assert.ok(nurHier ? dinge.every((e) => !e.ort || e.ort === key) : dinge.length > 2 + t.length, `${key}: ${dinge.map((e) => e.t)}`);
  if (dinge.length < 2) {
    // (nur bei La Famila und an der Scambetrugstüte steht fest, was es gibt)
    assert.ok(laden === 'scambetrug' || laden === 'laFamila', `${key}: nichts zu wählen`);
    continue;
  }
  let vorher = '';
  let siege = 0;
  let frage;
  for (let i = 0; i < 1000; i++) {
    const w = g.markt.wahl.plane(dinge, t, g.gags.fund.laden[laden]);
    const auswahl = w.auswahl.map((e) => e.t);
    assert.ok(!t.length || auswahl.some((x) => t.includes(x)), `${key}: ${auswahl}`);
    if (t.includes(auswahl[w.favorit])) siege++;
    if (w.frage) {
      assert.notEqual(w.frage, frage);
      frage = w.frage;
    }
    const heute = (dinge.length > 2 ? auswahl.sort() : auswahl).join('|');
    assert.notEqual(heute, vorher);
    vorher = heute;
  }
  const alle = !t.length ? 0 : t.length === dinge.length ? 1000 : null;
  assert.ok(alle === null ? siege > 400 && siege < 600 : siege === alle, key + ' ' + siege);
  orte++;
}
console.log(anzahl, 'Abstimmungen,', solo, 'ohne Wahl,', fragen, 'Fragen,', orte, 'Orte mit örtlichem Favoriten. Wer beim Einparken wählt, wartet höchstens', dazu.toFixed(2), 's länger.');
