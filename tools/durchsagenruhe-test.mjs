// Prüfstand: Sprachdurchsagen wiederholen sich nicht so bald (Besitzer, 27.12.2026: „Manche Durchsagen wiederholen sich
// schon recht oft“, „Die Raabstory zB“). Bis dahin begann jeder Stream mit vollem Stapel, ohne zu wissen, was im letzten zu
// hören war. Gemessen in 14 Streams zu 45 Minuten: 42 % der Durchsagen kamen schon im Stream davor, 71 % in einem der drei
// davor, „Da vorn steht vielleicht ein Ü-Wagen“ in jedem einzelnen. Seither merkt sich der Spielstand, was zu hören war
// (save.gehoert): 1 % und 63 %, jede kommt also frühestens nach rund zwei Streams wieder. Eine Durchsage zu einem Ort kommt anderswo nur, wenn sie zu dem passt, was gerade geschieht
// (durchsagen.js FERN; Besitzer, 27.12.2026: „es ist kein No Go, wenn es zur Situation passt - wie beim Strafzettel“).
//   1. Das Gedächtnis: Spielstand laden und speichern, ältere und kaputte Stände, Länge, eindeutige Merkmale.
//   2. Aus der Ferne: Jede nennt ihren Ort, hat einen Anlass und behauptet nichts, was nur dort oder nur jetzt stimmt.
//   3. Die Wahl: Was eben zu hören war, hat keinen Vorrang mehr; zwei zum selben Running Gag kommen nicht bald nacheinander;
//      einem Ort bleibt für den Besuch immer etwas Eigenes.
//   4. Fünf Streams hintereinander mit demselben Spielstand.
//   node tools/durchsagenruhe-test.mjs
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { Durchsagen, ALL, STAPEL, FERN, THEMEN, merkmal, zurLage } from '../src/game/durchsagen.js';
import { places } from '../src/map/graph.js';
import { FACTS } from '../src/game/parts/ereignisse.js';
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
  ok(FERN.length >= 30 && FERN.length < 100, `${FERN.length} Durchsagen aus der Ferne (soll 30 bis 100: ausgesucht, kein Füllstoff)`);
  // (Stichworte, die fast immer gelten, sind kein Anlass)
  const IMMER = ['netz', 'trocken', 'faehrt', 'nichtsiegen', 'sonstwo', 'rechtsverkehr', 'europa', 'ziel', 'hell'];
  for (const i of FERN) {
    const d = STAPEL[i];
    const keys = d.anderswo.split(' ');
    const name = places.find((p) => p.key === d.ort).name;
    ok(d.ort && !d.when && !d.adam, `aus der Ferne trotz Stichwort oder Antwort: „${d.text}“`);
    ok(keys.every((k) => FACTS[k]) && keys.some((k) => !IMMER.includes(k)), `aus der Ferne ohne Anlass (${d.anderswo}): „${d.text}“`);
    ok(!/\b(hier|heute|jetzt|gleich|links|rechts|Ziel)\b/i.test(d.text) && !/^(Hallo|Moin)\b/.test(d.text), `passt nur am Ort: „${d.text}“`);
    ok(name.split(/[ -]/).some((n) => n.length > 3 && d.text.includes(n)), `nennt ihren Ort nicht (${name}): „${d.text}“`);
  }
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
    if (reihe.indexOf(i) > reihe.length / 2) jung++;
  }
  ok(!zweimal, `gleich nach der einen Raab-Story kam in ${zweimal} von 300 Fällen die andere`);
  ok(!jung, `in ${jung} von 300 Fällen kam eine aus der jüngeren Hälfte des Gedächtnisses`);
  ok(THEMEN.every((re) => STAPEL.some((d) => re.test(d.text))), 'ein Running Gag ohne Durchsage (THEMEN)');

  // aus der Ferne nur mit Anlass, dann aber vor dem Geplauder; keine doppelt, und jeder Ort behält etwas für den Besuch
  const laboe = STAPEL.findIndex((d) => /Strafzettel/.test(d.text));
  const nach = (...wahr) => (d) => !d.ort && (!d.when || d.when.split(' ').every((k) => wahr.includes(k)));
  let ohneAnlass = 0;
  const geblitzt = new Set();
  const regen = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const zug = (...wahr) => {
      const D = new Durchsagen(spiel());
      D.reset(seed);
      return [D.draw(nach(...wahr)), D.fern];
    };
    if (zug('ab', 'faehrt', 'ziel')[1]) ohneAnlass++;
    const [b, bf] = zug('geblitzt');
    if (bf) geblitzt.add(b);
    const [r, rf] = zug('regen');
    if (rf) regen.add(r);
  }
  ok(!ohneAnlass, `ohne Anlass kam in ${ohneAnlass} von 200 Zügen eine aus der Ferne`);
  ok(FERN.includes(laboe) && geblitzt.has(laboe) && [...geblitzt].every((i) => STAPEL[i].anderswo === 'geblitzt'), 'nach einem Blitzer kommt der Strafzettel von Laboe nie, oder etwas, das nicht dazu passt');
  ok(regen.size > 2 && [...regen].every((i) => STAPEL[i].anderswo === 'regen'), `bei Regen kamen ${regen.size} aus der Ferne, oder etwas, das nicht dazu passt`);
  const D = new Durchsagen(spiel());
  D.reset(4);
  const alles = (d) => !d.ort;
  const gesagt = [];
  for (let k = 0; k < 400; k++) {
    const i = D.draw(alles);
    D.merke(i);
    if (D.fern) gesagt.push(i);
  }
  ok(gesagt.length > 20 && new Set(gesagt).size === gesagt.length && gesagt.every((i) => FERN.includes(i)), `aus der Ferne: ${gesagt.length} Züge, ${new Set(gesagt).size} verschiedene`);
  for (const ort of new Set(gesagt.map((i) => STAPEL[i].ort))) ok(Array.from({ length: 40 }, () => D.eigene((d) => !d.when || d.when === 'drin', ort, '', []).length).some(Boolean), `${ort} hat beim Besuch nichts Eigenes mehr zu sagen`);
  const E = new Durchsagen(spiel());
  const zu = (hier, ziel, ort) => E.ferne(alles, hier, ziel).filter((i) => STAPEL[i].ort === ort).length;
  ok(zu('', '', 'Laboe') && zu('', '', 'Augsburg') && !zu('', 'Laboe', 'Laboe') && !E.ferne(alles, 'Laboe', '').length, 'aus der Ferne kommt eine zum Ziel oder mitten in einem Ort, oder zu Laboe und Augsburg nie eine');
  E.orte.add('Laboe');
  ok(!zu('', '', 'Laboe') && zu('', '', 'Augsburg'), 'aus der Ferne kommt eine zu einem Ort, durch den der Wagen schon fuhr');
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
    g.dsMoment('blitz');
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
    g.t = g.ds.pending.at + (wo === 'vorbei' ? 60 : 0.01);
    g.updateDurchsagen();
    const mal = log.say.filter((s) => s.text === d.text).length;
    return { mal, gemerkt: g.ds.gehoert.includes(merkmal(d)), fern: log.say.some((s) => FERN.some((i) => STAPEL[i].text === s.text && STAPEL[i].ort !== 'Bielefeld')) };
  };
  const [frei, ort, ziel, vorbei] = ['frei', 'ort', 'ziel', 'vorbei'].map(probe);
  ok(frei.mal === 1 && frei.gemerkt, `auf freier Strecke kam die gekaufte aus der Ferne ${frei.mal}-mal (soll 1)`);
  ok(ort.mal === 0 && !ort.gemerkt && !ort.fern, 'erst hinter dem Ortsschild gesprochen, kam trotzdem eine aus der Ferne');
  ok(ziel.mal === 0 && !ziel.gemerkt, 'ihr Ort wurde nach dem Kauf das Ziel, und sie kam trotzdem ungeprüft');
  ok(vorbei.mal === 0 && !vorbei.gemerkt, 'eine Minute nach dem Blitzer kam die gekaufte aus der Ferne noch, obwohl ihr Anlass vorbei war');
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
