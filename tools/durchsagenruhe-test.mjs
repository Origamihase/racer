// Prüfstand: Sprachdurchsagen wiederholen sich nicht so bald (Besitzer, 27.12.2026: „Manche Durchsagen wiederholen sich
// schon recht oft“, „Die Raabstory zB“). Bis dahin begann jeder Stream mit vollem Stapel, ohne zu wissen, was im letzten zu
// hören war. Gemessen in 14 Streams zu 45 Minuten: 42 % der Durchsagen kamen schon im Stream davor, 71 % in einem der drei
// davor, „Da vorn steht vielleicht ein Ü-Wagen“ in jedem einzelnen. Seither merkt sich der Spielstand, was zu hören war
// (save.gehoert), und viele Durchsagen der Orte kommen auch anderswo (durchsagen.js ausDerFerne): 3 % und 24 %.
//   1. Das Gedächtnis: Spielstand laden und speichern, ältere und kaputte Stände, Länge, eindeutige Merkmale.
//   2. Aus der Ferne: Jede nennt ihren Ort und behauptet nichts, was nur dort oder nur jetzt stimmt.
//   3. Die Wahl: Was eben zu hören war, hat keinen Vorrang mehr; zwei zum selben Running Gag kommen nicht bald nacheinander;
//      einem Ort bleibt für den Besuch immer etwas Eigenes.
//   4. Fünf Streams hintereinander mit demselben Spielstand.
//   node tools/durchsagenruhe-test.mjs
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { Durchsagen, ALL, STAPEL, FERN, THEMEN, ausDerFerne, merkmal, zurLage } from '../src/game/durchsagen.js';
import { places } from '../src/map/graph.js';
import { DEFAULT_SAVE, GEHOERT_MAX, parseSave } from '../src/save.js';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};
const spiel = (gehoert = []) => ({ t: 0, save: { gehoert }, world: { trip: () => null }, gags: { nextTown: () => null }, navi: { target: null } });
const ohneWort = (d) => !d.when && !d.ort;

// --- 1. das Gedächtnis ------------------------------------------------------------------------------------------------
{
  ok(new Set(STAPEL.map(merkmal)).size === STAPEL.length, 'zwei Durchsagen haben dasselbe Merkmal');
  const lade = (gehoert) => parseSave(JSON.stringify({ ...DEFAULT_SAVE, gehoert })).gehoert;
  ok(lade(['a', 'b']).join() === 'a,b', 'die gehörten Durchsagen überstehen Speichern und Laden nicht');
  ok(lade(undefined).length === 0 && lade('x').length === 0 && lade({}).length === 0 && lade([1, null, 'a', 'viel zu langer Text']).join() === 'a', 'ein älterer oder kaputter Spielstand bringt ein kaputtes Gedächtnis');
  ok(lade(Array.from({ length: GEHOERT_MAX + 5 }, (_, i) => 'k' + i))[0] === 'k5', 'das geladene Gedächtnis ist zu lang oder behält die ältesten');
  const g = spiel();
  const D = new Durchsagen(g);
  const vorher = g.save.gehoert;
  for (let i = 0; i < GEHOERT_MAX + 50; i++) D.merke(i);
  D.merke(100);
  ok(vorher.length === 0, 'merke ändert die alte Liste: Der Vergleich der Tabs (save.js mergeSave) sähe keine Änderung');
  ok(g.save.gehoert.length === GEHOERT_MAX && g.save.gehoert.at(-1) === merkmal(STAPEL[100]) && new Set(g.save.gehoert).size === GEHOERT_MAX, 'das Gedächtnis ist zu lang, doppelt oder falsch geordnet');
}

// --- 2. aus der Ferne -------------------------------------------------------------------------------------------------
{
  ok(FERN.length > 400, `nur ${FERN.length} Durchsagen aus der Ferne`);
  for (const i of FERN) {
    const d = STAPEL[i];
    ok(d.ort && !d.when && !d.adam, `aus der Ferne trotz Stichwort oder Antwort: „${d.text}“`);
    ok(!/\b(hier|heute|jetzt|gleich|links|rechts|Ziel|Navi)\b/i.test(d.text) && !/^(Hallo|Moin)\b/.test(d.text), `passt nur am Ort: „${d.text}“`);
  }
  const fern = (text, ort = 'Kiel', mehr = {}) => ausDerFerne({ text, ort, ...mehr });
  ok(fern('In Kiel ruft man Filmerei.') && fern('Grüße nach Kiel!'), 'ein Satz über Kiel gilt nicht aus der Ferne');
  ok(!fern('Hallo Kiel! Einmal Waffel, bitte.') && !fern('In Kiel regnet es heute.') && !fern('Hier spricht der Hafen von Kiel.') && !fern('Einmal Waffel, bitte.') && !fern('In Kiel gibt es Waffeln.', 'Kiel', { when: 'drin' }), 'ein Satz, der nur in Kiel stimmt, gilt auch aus der Ferne');
}

// --- 3. die Wahl ------------------------------------------------------------------------------------------------------
{
  // was zur Lage passt und eben erst zu hören war, drängelt nicht mehr vor
  const lage = ALL.flatMap((d, i) => (d.when === 'ab' || d.when === 'ziel' ? [i] : []));
  const passt = (d) => !d.ort && (!d.when || d.when === 'ab' || d.when === 'ziel');
  const anteil = (gehoert) => {
    let n = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const D = new Durchsagen(spiel(gehoert));
      D.reset(seed);
      if (lage.includes(D.draw(passt))) n++;
    }
    return n / 300;
  };
  const [frisch, eben] = [anteil([]), anteil(lage.map((i) => merkmal(STAPEL[i])))];
  ok(lage.length >= 4 && zurLage(ALL[lage[0]]) && frisch > 0.5 && eben === 0, `zur Lage: frisch in ${frisch}, eben gehört in ${eben} der Züge (soll über 0,5 und 0)`);

  // es kommt, was am längsten her ist, und nichts zum Running Gag von eben
  const raab = ALL.flatMap((d, i) => (/Raab/.test(d.text) ? [i] : []));
  ok(raab.length >= 2, 'die Raab-Story hat keine zwei Durchsagen mehr');
  let zweimal = 0;
  let jung = 0;
  const reihe = ALL.flatMap((d, i) => (ohneWort(d) ? [i] : []));
  for (let seed = 1; seed <= 300; seed++) {
    const D = new Durchsagen(spiel([...reihe.filter((i) => i !== raab[1] && i !== raab[0]), raab[0]].map((i) => merkmal(STAPEL[i]))));
    D.reset(seed);
    const i = D.draw(ohneWort);
    if (i === raab[1]) zweimal++;
    if (!D.fern && reihe.indexOf(i) > reihe.length / 2) jung++;
  }
  ok(!zweimal, `gleich nach der einen Raab-Story kam in ${zweimal} von 300 Fällen die andere`);
  ok(!jung, `in ${jung} von 300 Fällen kam eine aus der jüngeren Hälfte des Gedächtnisses`);
  ok(THEMEN.every((re) => STAPEL.some((d) => re.test(d.text))), 'ein Running Gag ohne Durchsage (THEMEN)');

  // ein ganzer Stream aus der Ferne: keine doppelt, und jeder Ort behält etwas für den Besuch
  const D = new Durchsagen(spiel());
  D.reset(4);
  const gesagt = [];
  for (let k = 0; k < 400; k++) {
    const i = D.draw(ohneWort);
    D.merke(i);
    if (D.fern) gesagt.push(i);
  }
  ok(gesagt.length > 150 && new Set(gesagt).size === gesagt.length && gesagt.every((i) => FERN.includes(i)), `aus der Ferne: ${gesagt.length} Züge, ${new Set(gesagt).size} verschiedene`);
  for (const ort of new Set(gesagt.map((i) => STAPEL[i].ort))) ok(D.eigene((d) => !d.when, ort, '', []).length || Array.from({ length: 40 }, () => D.eigene((d) => !d.when || d.when === 'drin', ort, '', []).length).some(Boolean), `${ort} hat beim Besuch nichts Eigenes mehr zu sagen`);
  const E = new Durchsagen(spiel());
  const zu = (hier, ziel, ort) => E.ferne(hier, ziel).filter((i) => STAPEL[i].ort === ort).length;
  ok(zu('', '', 'Kiel') && zu('', '', 'Köln') && !zu('', 'Köln', 'Köln') && !E.ferne('Kiel', '').length, 'aus der Ferne kommt eine zum Ziel oder mitten in einem Ort, oder zu Kiel und Köln nie eine');
  E.orte.add('Kiel');
  ok(!zu('', '', 'Kiel') && zu('', '', 'Köln'), 'aus der Ferne kommt eine zu einem Ort, durch den der Wagen schon fuhr');
}

// --- im Spiel: gekauft auf freier Strecke, gesprochen erst hinter dem Ortsschild (gefunden von Codex, 27.12.2026) ----------
{
  const da = places.findIndex((p) => p.key === 'Bielefeld');
  // wo der Wagen ist, wenn sie sprechen soll, und ob sie dann kommt
  const probe = (wo) => {
    const { game: g, trip, log } = makeStream({ driver: DRIVERS.mittel, seed: 6 });
    let section = { kind: 'ab' };
    g.world.trip = () => Object.defineProperty(Object.create(trip), 'section', { get: () => section });
    g.t = 100;
    g.navi.target = null;
    g.updateDurchsagen();
    for (let k = 0; k < 50 && !g.ds.pending?.fern; k++) {
      g.ds.pending = null;
      g.T.durchsage = 0;
      g.updateDurchsagen();
    }
    const d = STAPEL[g.ds.pending.i];
    if (wo === 'ort') section = { ...trip.section, kind: 'stadt', place: da, node: places[da].node };
    g.navi.driveSecs = () => 600; // (die gestellte Strecke kennt keinen Weg zum Ziel)
    if (wo === 'ziel') g.navi.target = { ...g.navi.targets[0], place: places.findIndex((p) => p.key === d.ort) };
    // (Ruhe, gleich was der Zufall vorher sprechen ließ: Geprüft wird nur, ob die Durchsage noch passt)
    g.dsQuiet = () => true;
    g.folgeIn = () => Infinity;
    g.t = g.ds.pending.at + 0.01;
    g.updateDurchsagen();
    const mal = log.say.filter((s) => s.text === d.text).length;
    return { mal, gemerkt: g.ds.gehoert.includes(merkmal(d)), fern: log.say.some((s) => FERN.some((i) => STAPEL[i].text === s.text && STAPEL[i].ort !== 'Bielefeld')) };
  };
  const [frei, ort, ziel] = [probe('frei'), probe('ort'), probe('ziel')];
  ok(frei.mal === 1 && frei.gemerkt, `auf freier Strecke kam die gekaufte aus der Ferne ${frei.mal}-mal (soll 1)`);
  ok(ort.mal === 0 && !ort.gemerkt && !ort.fern, 'erst hinter dem Ortsschild gesprochen, kam trotzdem eine aus der Ferne');
  ok(ziel.mal === 0 && !ziel.gemerkt, 'ihr Ort wurde nach dem Kauf das Ziel, und sie kam trotzdem ungeprüft');
}

// --- 4. fünf Streams mit demselben Spielstand ---------------------------------------------------------------------------
{
  let gehoert = [];
  const streams = [];
  for (let s = 1; s <= 5; s++) {
    const S = makeStream({ seed: s * 7 + 1, driver: [DRIVERS.zuegig, DRIVERS.mittel, DRIVERS.gemuetlich][s % 3], gehoert });
    const D = S.game.ds;
    const said = new Set();
    const merke = D.merke.bind(D);
    D.merke = (i) => (said.add(i), merke(i));
    S.step(30 * 60);
    gehoert = S.game.save.gehoert;
    streams.push([...said]);
  }
  let n = 0;
  let davor = 0;
  let drei = 0;
  streams.forEach((l, k) => {
    if (!k) return;
    n += l.length;
    davor += l.filter((i) => streams[k - 1].includes(i)).length;
    drei += l.filter((i) => streams.slice(Math.max(0, k - 3), k).some((x) => x.includes(i))).length;
  });
  const pct = (x) => Math.round((100 * x) / n);
  ok(n > 120, `nur ${n} Durchsagen in vier Streams`);
  ok(davor / n < 0.12, `${pct(davor)} % der Durchsagen kamen schon im Stream davor (soll unter 12)`);
  ok(drei / n < 0.25, `${pct(drei)} % der Durchsagen kamen schon in einem der drei Streams davor (soll unter 25)`);
  console.log(`  ${streams.map((l) => l.length).join(', ')} Durchsagen je Stream; schon im Stream davor ${pct(davor)} %, in einem der drei davor ${pct(drei)} %`);
}

console.log(fails ? `\n${fails} von ${checks} Prüfungen fehlgeschlagen` : `OK: ${checks} Prüfungen`);
process.exit(fails ? 1 : 0);
