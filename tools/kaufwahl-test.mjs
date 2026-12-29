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
//      passen zu seinen Zeilen. Das alles beginnt erst, wenn Mini Adam am Tresen steht: Vorher nennt niemand eine Ware (der
//      Eigentümer, 26.12.2026: „Bitte zeig die Auswahl erst, wenn wir den Laden erreicht haben und Mini Adam die Waren auch
//      sehen kann“).
//   3. Gekauft wird, was der Spieler nimmt, und nur das. Von selbst ist nichts markiert (der Eigentümer, 27.12.2026: „Beim
//      Mitleidskauf sollte die Wahl nicht automatisch auf das getroffen werden, was der Chat will“), und nimmt er bis zum Ende der
//      Bedenkzeit nichts, kauft Mini Adam nichts und steigt wieder ein. Wer gleich wählt, wartet nur, bis der Chat abgestimmt
//      hat, alles andere dauert gleich lang. Bleibt nur eine Sache übrig, stimmt niemand ab, sonst gilt dasselbe.
//   4. Bekommt der Chat seinen Wunsch, zählt der Kauf wie BrunnenTV. Sonst sinkt die Stimmung, und er sagt, was er wollte.
//   5. Tasten und Tippen: hinauf, hinunter, nehmen, es sich anders überlegen, bis der Chat abgestimmt hat. Auf dem Weg zum Tresen zählt noch nichts.
//   6. Das Studio erklärt das Menü einmal je Stream. Die Zusammenstellung wechselt, das örtliche Stück ist immer dabei.
//   7. Während der Erklärung bleibt der Platz unmittelbar über der Tafel frei.
import assert from 'node:assert/strict';
import { abschnitt, druck, HALTE, neben, nimm, vorlesbar } from './lib/parkluecke.mjs';
import { GAGS } from '../src/data.js';
import { places } from '../src/map/graph.js';
import { buchtOf } from '../src/world/xxl/plan.js';
import { EINKAEUFE, MITLEID_FUER, MITLEID_GEGEN, NICHTS_CHAT, NICHTS_SATZ, warenname } from '../src/data-funde.js';
import { LADEN_ORTE, LADEN_SZENE } from '../src/data-platzladen.js';
import { MARKT_ORTE, MARKT_SZENE } from '../src/data-weihnachtsmarkt.js';
import { ERLEBNIS_ORTE } from '../src/data-erlebnisse.js';
import { MARKT } from '../src/game/gags.js';
import { KAUF, KAUF_TEXT, doppelt } from '../src/game/marktkauf.js';
import { STIMMZETTEL, WAHL, prozente, waehle } from '../src/game/kaufwahl.js';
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
/** (nebenan: Vor dem kleinen Laden an der Straße kauft Mini Adam im Vorbeifahren, gags.js updateMitleid) */
const ort = (key, laden, seed, money = 100, nebenan = false) => {
  const sec = abschnitt(places.find((p) => p.key === key), false);
  const b = buchtOf(sec);
  const [s, x] = HALTE(b)[seed % 5];
  const S = neben(sec, { markt: { huetten: [{}], laden }, items: nebenan ? [-10, -5, 0, 5, 10].map((d) => ({ name: 'shopBakery@putz', x: 30, z: sec.s0 - s + d })) : [] }, s, x, { money, seed });
  return { ...S, b, sec };
};
const schablone = (liste) => {
  const muster = liste.map((t) => new RegExp('^' + t.split(/\{[tnd]\}/).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+') + '$', 'u'));
  return (text) => muster.some((m) => m.test(text));
};
const [gegen, fuer] = [schablone(MITLEID_GEGEN.map((e) => e.t)), schablone(MITLEID_FUER.map((e) => e.t))];

/** Wann der Spieler was nimmt: gleich, noch während der Chat abstimmt, oder erst so viele Sekunden danach. pfeil: mit den Tasten. */
const SPIELER = {
  'nimmt gleich den Wunsch des Chats': { wann: 'gleich', ding: (w) => w.favorit },
  'nimmt gleich etwas anderes': { wann: 'gleich', ding: (w) => (w.favorit + 1) % w.auswahl.length },
  'nimmt später den Wunsch des Chats': { wann: 2, ding: (w) => w.favorit },
  'nimmt später etwas anderes': { wann: 2, ding: (w) => (w.favorit + w.auswahl.length - 1) % w.auswahl.length },
  'überlegt lange und sucht dann mit den Tasten aus': { wann: 15, pfeil: true, ding: (w) => w.auswahl.length - 1 },
};
const ARTEN = Object.keys(SPIELER);

let anzahl = 0;
let solo = 0;
let fragen = 0;
const einstiege = new Set();
let dazu = -Infinity;

// Dieselbe Szene, dasselbe Sprechtempo und derselbe Haltepunkt. Die Dauer hängt auch vom
// Vorlesen von Zahlen ab (etwa bei der Currywurst), deshalb je Artikel mit und ohne Auswahl daneben.
function allein(key, laden, seed, e) {
  const { g, step } = ort(key, laden, seed);
  return mitStimme(({ spricht, takt }) => {
    spricht(g);
    g.markt.angebot = () => [e];
    g.markt.hinweis();
    assert.equal(druck({ g }), 'einparken');
    const { run } = g.markt;
    assert.ok(run.wahl.auswahl.length === 1 && run.wahl.favorit === null && !run.what, 'Die einzige Ware ist schon gekauft');
    const wann = {};
    step(60, () => {
      takt();
      if (g.markt.run) wann[run.phase] ??= run.phaseT;
      if (run.phase === 'wahl') g.markt.waehle({ ding: 0 });
    });
    assert.ok(wann.ausparken && run.what === e);
    return wann.ausparken - (wann.rede - wann.wahl);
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
    // (jedes zweite Mal hat er in einem früheren Stream schon etwas ausgesucht: Dann erklärt das Studio das Menü nicht mehr)
    g.save.kenntKaufmenue = !!(anzahl % 2);
    g.markt.hinweis();
    assert.equal(g.markt.tafel(), null);
    assert.equal(druck({ g }), 'einparken');
    const r = g.markt.run;
    const w = r.wahl;
    // Bei 1703 und 1704 begegnet derselbe Nick zweimal hintereinander.
    if (!anzahl) g.markt.n = 1702;
    const wann = {};
    const tafeln = [];
    let gewaehlt = false;
    let fertig = null; // seit wann der Wunsch des Chats feststeht
    step(75, () => {
      takt();
      const R = g.markt.run;
      if (!R) return;
      wann[R.phase] ??= R.phaseT;
      const T = g.markt.tafel();
      assert.equal(!!T, R.phase === 'wahl', `${wo}: Menü in der Phase ${R.phase}`);
      if (T) tafeln.push({ ...T, t: g.t, chat: log.chat.length });
      if (gewaehlt || R.phase !== 'wahl') return;
      if (w.fertig) fertig ??= g.t;
      // Bis er etwas aussucht, ist nichts markiert, und die Aktionstaste nimmt nichts, auch nicht den Wunsch des Chats
      g.markt.waehle({ nimm: true });
      const jetzt = g.markt.tafel();
      assert.ok(jetzt.zeiger === null && !jetzt.fest && !jetzt.gegen && !jetzt.entschieden && !log.klicks, `${wo}: Von selbst gilt „${w.dinge[jetzt.zeiger]?.name}“ (${JSON.stringify([jetzt.fest, jetzt.entschieden, log.klicks])})`);
      if (spieler.wann === 'gleich' ? g.t - R.phaseT > 1 : fertig !== null && g.t - fertig > spieler.wann - 0.05) {
        gewaehlt = true;
        if (spieler.pfeil) {
          g.markt.waehle({ schritt: -1 });
          g.markt.waehle({ nimm: true });
        } else g.markt.waehle({ ding: spieler.ding(w) ?? 0 });
      }
    });
    assert.ok(wann.rede && wann.ausparken && wann.aus && !g.markt.run && !g.markt.tafel(), wo);
    assert.ok(g.money >= 0 && log.zahlungen === 1, wo);
    assert.ok(log.chat.every((a) => a.name !== 'Mini Adam'));
    const einladung = saetze.filter((s) => s.voice === 'adam' && s.von < wann.rede);
    const erklaert = log.studio.filter((z) => z.text === KAUF_TEXT.menue);
    if (w.favorit === null) {
      // Nur eine Sache ist zu haben: Niemand stimmt ab, niemand fragt oder erklärt etwas, und niemand ist enttäuscht. Auch sie kauft
      // Mini Adam erst, wenn der Spieler sie nimmt
      solo++;
      const [d] = w.dinge;
      assert.ok(angebot.length === 1 && w.auswahl[0] === angebot[0] && r.what === angebot[0] && !w.stimmen.length && !einladung.length && !erklaert.length, wo);
      assert.ok(d.name === warenname(r.what) && Math.abs(money - g.money - d.preis) < 1e-9 && log.klicks === (spieler.pfeil ? 2 : 1), `${wo}: ${money - g.money} statt ${d.preis} €`);
      assert.ok(tafeln.every((T) => T.stand === null && T.favorit === null && !T.gegen) && String(log.laune) === 'mitleid' && !log.chat.some((c) => fuer(c.text) || gegen(c.text)), `${wo}: ${log.laune}`);
      assert.ok(Math.abs(wann.rede - wann.wahl - WAHL.zeigt - Math.max(spieler.wann === 'gleich' ? 1 : spieler.wann + 0.6, 0.6)) < 0.26, `${wo}: ${wann.rede - wann.wahl} s am Menü`);
      return;
    }

    // Was zur Wahl steht: beim Namen genannt, bezahlbar, mit dem örtlichen Stück
    const namen = w.dinge.map((d) => d.name);
    assert.ok([2, 3].includes(namen.length) && new Set(namen).size === namen.length, `${wo}: ${namen}`);
    assert.deepEqual(namen, w.auswahl.map(warenname));
    assert.ok(w.auswahl.every((e, i) => preise.has(e.t) && w.dinge[i].preis > 0 && w.dinge[i].preis <= preise.get(e.t) && reden[e.t].ding === w.dinge[i].ding), `${wo}: ${JSON.stringify(w.dinge)}`);
    const damals = vonHier(key, laden).filter((t) => preise.has(t));
    assert.ok(!damals.length || w.auswahl.some((e) => damals.includes(e.t)), `${wo}: ${namen} ohne ${damals}`);

    // Bis Mini Adam am Tresen steht, verrät niemand, was es gibt
    const verrat = [...log.chat, ...log.studio, ...log.toast].filter((z) => (z.t ?? z.ab) < wann.wahl && w.auswahl.some((e, i) => z.text.includes(namen[i]) || z.text.includes(e.t)));
    assert.ok(wann.wahl >= wann.aus + KAUF.aus + KAUF.totale - 1e-9 && !verrat.length, `${wo}: vor dem Tresen schon „${verrat[0]?.text}“`);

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
    const abstimmung = WAHL.vorlauf + WAHL.takt * (stimmen.length - 1) + WAHL.ergebnis;
    assert.ok(Math.abs(fest.t - wann.wahl - abstimmung) < 0.11 && fest.t > stimmen.at(-1).t && stimmen[0].t >= wann.wahl + WAHL.vorlauf - 1e-9, `${wo}: Der Wunsch steht nach ${fest.t - wann.wahl} s fest, nicht nach ${abstimmung}`);

    // Gekauft wird, was der Spieler nimmt, zum Preis aus dem Menü
    const i = spieler.ding(w);
    assert.equal(r.what, w.auswahl[i], `${wo}: Gekauft hat er ${r.what.t}`);
    assert.ok(Math.abs(money - g.money - w.dinge[i].preis) < 1e-9, `${wo}: bezahlt ${money - g.money} statt ${w.dinge[i].preis} €`);
    assert.ok(log.toast.some((a) => a.key === 'mitleid' && a.text.includes(': ' + (r.what.kurz ?? r.what.t) + ' ·')));
    assert.ok(ende.fest && ende.entschieden && ende.zeiger === i && ende.gegen === (i !== w.favorit), wo);
    assert.equal(log.klicks, spieler.pfeil ? 2 : 1, wo);
    const dauer = wann.rede - wann.wahl;
    const soll = abstimmung + (spieler.wann === 'gleich' ? 0 : spieler.wann) + WAHL.zeigt;
    assert.ok(Math.abs(dauer - soll) < 0.26, `${wo}: Ausgesucht wird ${dauer.toFixed(2)} s lang, nicht ${soll}`);

    // Die Stimmung: wie bei BrunnenTV oder enttäuscht
    const enttaeuscht = i !== w.favorit;
    assert.deepEqual(log.laune, enttaeuscht ? ['mitleidGegen', 'enttaeuscht'] : ['mitleid'], wo);
    const [boese, froh] = [gegen, fuer].map((f) => log.chat.filter((c) => f(c.text)));
    assert.ok(enttaeuscht ? boese.length >= 6 && !froh.length && boese.every((c) => c.t > fest.t) : !boese.length && froh.length === 1, `${wo}: ${[...boese, ...froh].map((c) => c.text)}`);
    assert.ok(log.chat.every((c) => !/[{}]|undefined/.test(c.text)), wo);
    const wunsch = w.auswahl[w.favorit];
    const rand = log.toast.filter((a) => a.text.startsWith('💔'));
    assert.deepEqual(rand.map((a) => a.text), enttaeuscht ? ['💔 Der Chat wollte ' + (wunsch.kurz ?? wunsch.t)] : [], wo);
    assert.ok(rand.every((a) => [...a.text].length <= 62));

    // Gesprochen wird beim Aussuchen höchstens eins: wie das Menü geht (beim allerersten Mal), oder später Mini Adams Frage
    assert.ok(g.save.kenntKaufmenue && g.save.kannEinparken, `${wo}: Das Studio erklärt es im nächsten Stream noch einmal`);
    assert.equal(erklaert.length, anzahl % 2 ? 0 : 1, wo);
    assert.ok(einladung.length <= (anzahl % 2 ? 1 : 0), wo);
    assert.ok(!log.chat.some((c) => doppelt(c.text, einladung.map((s) => s.text))), `${wo}: Der Chat schreibt, was Mini Adam eben gesagt hat`);
    if (einladung.length) {
      fragen++;
      einstiege.add(einladung[0].text);
      assert.ok(einladung[0].von >= wann.wahl && einladung[0].ganz && einladung[0].bis < wann.rede + 1, `${wo}: gefragt von ${einladung[0].von} bis ${einladung[0].bis}, am Tresen ab ${wann.wahl}, weiter ab ${wann.rede}`);
    }
    anzahl++;
    return { ende: wann.ausparken - dauer, artikel: r.what };
  });
  if (mit) {
    const delta = mit.ende - allein(key, laden, seed, mit.artikel);
    assert.ok(delta <= 1 + 1e-9, `${wo}: dauert ${delta} s länger`);
    dazu = Math.max(dazu, delta);
  }
}

const berlin = ort('Berlin', 'shopVeg', 1);
const amStand = berlin.g.markt.angebot(berlin.sec);
assert.ok(amStand.length > 1 && amStand.some((e) => e.t === 'eine Berliner Birne'), 'In Berlin gibt es keine Auswahl neben der Birne');

// Alle Orte mit festem Kauf und alle Weihnachtsmärkte, auf denen er etwas kauft (in Gifhorn gibt es stattdessen das Kinderauto
// und in Speyer die Glückskekse, erlebnisse-test), auch bei kleinem Budget.
const MAERKTE = Object.keys(MARKT_ORTE).filter((key) => !ERLEBNIS_ORTE[key]);
assert.equal(MAERKTE.length, 31);
for (const [key, { laden }] of Object.entries(LADEN_ORTE)) {
  kaufe(key, laden, anzahl + solo);
  kaufe(key, laden, anzahl + solo, 3);
}
for (const key of MAERKTE) kaufe(key, MARKT, anzahl + solo);
assert.ok(anzahl > 30 && solo > 0 && fragen > 3);
assert.ok(einstiege.size >= 2);

// --- 5. Tasten und Tippen -------------------------------------------------------------------------------------------------
{
  const w = { auswahl: [1, 2, 3], favorit: 1, fertig: false, zeiger: null, fest: false };
  const tut = (was, zeiger, fest, neu = true) => {
    assert.equal(waehle(w, was), neu, JSON.stringify(was));
    assert.deepEqual([w.zeiger, w.fest], [zeiger, fest], JSON.stringify(was));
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
  // Steht das Ergebnis fest, ist der Wunsch des Chats (1) trotzdem nicht markiert: Der Pfeil beginnt oben oder unten
  Object.assign(w, { zeiger: null, fest: false, fertig: true });
  tut({ nimm: true }, null, false, false);
  tut({ schritt: 1 }, 0, false);
  Object.assign(w, { zeiger: null });
  tut({ schritt: -1 }, 2, false);
  tut({ nimm: true }, 2, true);
}
// Nimmt der Spieler nichts, wird auch nichts gekauft, auch nicht, was er gerade markiert hat (der Eigentümer, 27.12.2026: „Wenn beim
// Mitleidskauf nichts gewählt wird, wird auch nichts gekauft (statt einer automatischen Auswahl)“). Die Bedenkzeit steht im Menü.
// Danach sagt Mini Adam, dass er sich nicht entscheiden konnte („Ok, er konnte sich dann nicht entscheiden“), und steigt wieder ein:
// Nichts ist gebucht, niemand ist enttäuscht, niemand jubelt, und niemand drängt noch. Die Lücke darf er danach noch einmal nehmen.
// Dasselbe mit 2 € in der Kasse, wenn nur eine Sache übrig bleibt (Codex, 27.12.2026: Die kaufte Mini Adam noch von selbst)
{
  const drang = new Set(GAGS.mitleid.vor);
  for (const [was, pfeile] of [['nichts markiert', []], ['markiert, aber nicht genommen', [2]], ['immer wieder etwas anderes markiert', [5, 18, 37, 55]]]) {
    for (let seed = 1; seed <= 8; seed++) {
      const geld = seed > 4 ? 2 : 100;
      const wo = `${was}, Stream ${seed}, ${geld} €`;
      const { g, log, sec, step } = ort(seed % 2 ? 'Berlin' : 'Innsbruck', seed % 2 ? 'shopVeg' : MARKT, seed, geld, true);
      g.markt.hinweis();
      assert.equal(druck({ g }), 'einparken');
      const { run } = g.markt;
      const einzeln = run.wahl.auswahl.length === 1;
      assert.ok(einzeln === (geld === 2) && !run.what && g.markt.waren(sec).length > 2, `${wo}: ${run.wahl.dinge.map((d) => d.name)}`);
      const NICHTS = [NICHTS_SATZ, NICHTS_CHAT].map((L) => new Set(L.filter((e) => !einzeln || !e.mehrere).map((e) => e.t)));
      // (die einzige Ware ist nach dem ersten Druck markiert, der nächste ändert nichts mehr)
      const offen = einzeln ? pfeile.slice(0, 1) : [...pfeile];
      const letzter = offen.at(-1) ?? 0;
      let ab = null;
      let zu = null;
      let rest = Infinity;
      const phasen = [];
      step(110, () => {
        const T = g.markt.tafel();
        if (g.markt.run && phasen.at(-1) !== run.phase) phasen.push(run.phase);
        if (!T) {
          if (ab !== null) zu ??= g.t;
          return;
        }
        assert.equal(T.rest === null, !run.wahl.fertig, wo);
        if (T.rest === null) return;
        ab ??= g.t;
        assert.ok(T.rest <= rest + 1e-9 && T.rest > 0, `${wo}: noch ${T.rest} s nach ${rest} s`);
        rest = T.rest;
        if (!(g.t - ab >= offen[0])) return;
        // (wer weiter aussucht, bekommt die ganze Zeit noch einmal)
        offen.shift();
        g.markt.waehle({ schritt: 1 });
        rest = Infinity;
      });
      const gewartet = zu - ab - letzter;
      assert.ok(Math.abs(gewartet - WAHL.bedenkzeit) < 0.11, `${wo}: Das Menü schließt ${gewartet.toFixed(2)} s nach dem letzten Druck`);
      assert.deepEqual(phasen, ['einparken', 'aus', 'wahl', 'nichts', 'ein', 'ausparken'], wo);
      assert.ok(!g.markt.run && !run.what && g.money === geld && !log.zahlungen && !log.geld.length && !Object.keys(g.breakdown).length && !log.laune.length, `${wo}: Trotzdem gekauft: ${run.what?.t}, ${g.money} €, ${log.laune}`);
      const satz = log.adam.filter((z) => z.t >= zu);
      assert.ok(satz.length === 1 && satz[0].name === 'Mini Adam' && NICHTS[0].has(satz[0].text), `${wo}: ${satz.map((z) => z.text)}`);
      const danach = log.chat.filter((z) => z.t >= zu).map((z) => z.text);
      assert.ok(danach.length === 3 && new Set(danach).size === 3 && danach.every((l) => NICHTS[1].has(l)), `${wo}: ${danach}`);
      const alle = log.chat.map((z) => z.text);
      assert.ok(new Set(alle).size === alle.length && alle.some((l) => drang.has(l)), `${wo}: Beim Warten schreibt der Chat zweimal dasselbe oder gar nichts`);
      const rand = log.toast.filter((z) => z.t >= zu && z.key !== 'marktkauf').map((z) => z.text);
      assert.deepEqual(rand, [KAUF_TEXT.nichts], wo);
      // Das zählt nicht als gelernt, und an derselben Lücke geht es gleich noch einmal, diesmal mit Einkauf
      assert.ok(!g.save.kenntKaufmenue && !g.markt.done.has(sec), wo);
      g.player.s = (buchtOf(sec).s0 + buchtOf(sec).s1) / 2;
      g.markt.hinweis();
      assert.equal(druck({ g }), 'einparken', `${wo}: kein zweiter Versuch`);
      step(60, () => g.markt.run?.wahl.fertig && nimm(g));
      assert.ok(!g.markt.run && log.zahlungen === 1 && !!g.save.kenntKaufmenue === !einzeln && g.markt.done.has(sec), `${wo}: Beim zweiten Versuch kein Einkauf`);
    }
  }
  // (kommt es öfter vor, sagt er jedes Mal etwas anderes)
  const { g } = ort('Berlin', 'shopVeg', 1);
  assert.equal(new Set(NICHTS_SATZ.map(() => g.markt.nichts.satz().t)).size, NICHTS_SATZ.length);
  for (const { t } of NICHTS_SATZ) assert.ok(vorlesbar(t) && !/\b(Sie|Ihnen|Ihre[mnrs]?)\b/.test(t), t);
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
// Auf dem Weg zum Tresen zählt noch nichts. Solange der Chat abstimmt, darf er wechseln. Danach ändert kein Druck noch etwas
{
  const { g, log, step } = ort('Berlin', 'shopVeg', 2);
  g.markt.hinweis();
  druck({ g });
  const { run } = g.markt;
  const n = run.wahl.auswahl.length;
  step(1);
  g.markt.waehle({ ding: 0 });
  step(run.fahrt.ein);
  assert.equal(run.phase, 'aus');
  g.markt.waehle({ ding: 0 });
  assert.ok(!run.wahl.fest && run.wahl.zeiger === null && !log.klicks && !g.markt.tafel(), 'Beim Einparken oder Aussteigen zählt schon ein Druck');
  step(KAUF.aus);
  g.markt.waehle({ ding: 0 });
  assert.ok(!run.what && g.markt.tafel().fest);
  step(1);
  g.markt.waehle({ ding: n - 1 });
  step(4.5);
  assert.equal(run.what, run.wahl.auswahl[n - 1]);
  const [klicks, tafel] = [log.klicks, g.markt.tafel()];
  g.markt.waehle({ ding: 0 });
  g.markt.waehle({ schritt: 1, nimm: true });
  assert.ok(log.klicks === klicks && run.what === run.wahl.auswahl[n - 1] && (!tafel || tafel.zeiger === n - 1));
}

// --- 6. Wechsel der Auswahl, Gewinnanteil der örtlichen Artikel und ein eigener Zufall -------------------------------------
let orte = 0;
for (const [key, laden] of [...Object.entries(LADEN_ORTE).map(([key, o]) => [key, o.laden]), ...MAERKTE.map((key) => [key, MARKT])]) {
  const t = vonHier(key, laden);
  const { g, sec } = ort(key, laden, 11);
  const dinge = g.markt.angebot(sec);
  // In einem Laden gibt es nichts, was es nur anderswo gab. Am Weihnachtsmarkt stammt alles von einem Markt: Wo Adam mindestens
  // drei Dinge gefunden hat, gibt es nur die, sonst auch die von anderen Märkten.
  const nurHier = laden !== MARKT || t.length > 2;
  assert.ok(nurHier ? dinge.every((e) => !e.ort || e.ort === key) : dinge.length > 2 + t.length, `${key}: ${dinge.map((e) => e.t)}`);
  if (dinge.length < 2) {
    // (nur an der Scambetrugstüte steht fest, was es gibt)
    assert.ok(laden === 'scambetrug', `${key}: nichts zu wählen`);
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

// --- 7. Der erste Erklärsatz lässt die Waren auf dem Tresen frei (#541) --------------------------------------------------
{
  const { installHud } = await import('./lib/fakedom.mjs');
  const { tafelMasse } = await import('../src/ui/sicht.js');
  const { g, step } = ort('Katowice', MARKT, 3);
  g.markt.hinweis();
  druck({ g });
  let T;
  step(30, () => { T ??= g.markt.tafel(); });
  assert.ok(T && T.dinge.length >= 2);
  for (const [width, height] of [[375, 553], [360, 512], [320, 568], [390, 720], [768, 1024], [1280, 720]]) {
    const body = installHud({ width, height });
    const { UI } = await import('../src/ui/ui.js');
    const hud = new UI(body);
    // Das kleine DOM misst keine Breiten. Dieselbe Platzwahl wie in UI.layout().
    const streifen = tafelMasse(width, height).platz === 'streifen';
    hud.hud.classList.toggle('tafel-streifen', streifen);
    const oben = () => hud.hud.classList.contains('kauf-satz');
    const hinweis = hud.toast('Angekommen');
    hud.tickNotices(0.25);
    hud.studio(KAUF_TEXT.menue, 5);
    hud.lastHud = 10;
    hud.update(0, { clock: 600, markt: { tafel: () => T } });
    assert.equal(oben(), width < height, `${width} × ${height} – Satz unter Infofeld und Chat`);
    const kurz = hud.toast('Bald zu spät', 'info', '', null, { frist: 0.5 });
    hud.tickNotices(1);
    assert.ok(kurz.gone && !hud.notices.length, 'Die Frist einer wartenden Meldung läuft weiter');
    assert.equal(hinweis.age, streifen ? 0.25 : 1.25);
    hud.tickLines(6);
    hud.update(0, { clock: 600, markt: { tafel: () => T } });
    assert.ok(!oben());
    hud.tickNotices(0.5);
    assert.equal(hinweis.age, streifen ? 0.75 : 1.75);
    hinweis.drop();
    const angebot = hud.toast('Wette', 'info', '', null, { frist: 2, steht: true });
    hud.studio(KAUF_TEXT.menue, 5);
    hud.update(0, { clock: 600, markt: { tafel: () => T } });
    hud.tickNotices(2);
    assert.ok(angebot.gone, 'Ein abgelaufenes Angebot kehrt nicht wieder');
    hud.update(0, null);
    assert.ok(!oben(), 'Beim Verlassen des Tresens ist der Platz wieder frei');
  }
}
console.log(anzahl, 'Abstimmungen,', solo, 'ohne Wahl,', fragen, 'Fragen,', orte, 'Orte mit örtlichem Favoriten. Neben der Zeit im Menü dauert ein Einkauf höchstens', dazu.toFixed(2), 's länger.');
