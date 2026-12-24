// Prüfstand SkylineTV-Hymne als Sprachdurchsage (Besitzer, 08.12.2026, Idee 6 aus dem Wissensarchiv): Adams Reim „Wir
// sind in {Ort} und wir streamen in Full HD“ (Nürnberg 2018 und weitere Streams) kommt als gekaufte Durchsage kurz nach
// dem Ortsschild des Navi-Ziels (eigener Kauf, data.js HYMNE) – mit dem richtigen Ortsnamen, nur im Ort, höchstens einmal je Ziel –, und auf
// jeder Fähre heißt sie „Wir sind auf offenem Meer und wir streamen in Full HD“ – nur an Bord.
// node tools/hymne-test.mjs
import { readFileSync } from 'node:fs';
import { HYMNE, DURCHSAGEN, fillTemplate } from '../src/data.js';
import { places } from '../src/map/graph.js';
import { TERM } from '../src/world/kit/terminalplan.js';
import { makeStream, DRIVERS } from './stream-sim.mjs';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    if (fails <= 25) console.log('  FEHLER: ' + msg);
  }
};

// --- Die Durchsagen ---------------------------------------------------------------------------------------------------
const ort = HYMNE.ort;
const meer = HYMNE.meer;
ok(ort.length >= 2 && ort.every((d) => d.text.includes('Wir sind in {ort} und wir streamen in Full HD!')), 'Hymne am Ortsschild fehlt oder ohne Ort');
ok(meer.length === 1 && meer[0].text.includes('Wir sind auf offenem Meer und wir streamen in Full HD!'), 'Hymne auf der Fähre fehlt');
ok(ort.some((d) => d.text.startsWith('Alle aufstehen, Hand aufs Herz!')), '„Alle aufstehen, Hand aufs Herz“ fehlt');
ok(HYMNE.chance > 0.2 && HYMNE.chance < 1, `Hymne kommt immer oder fast nie (${HYMNE.chance})`);
// Regeln wie für die Durchsagen (testlauf6-test): keine Ziffern, kurz genug für die Karte, Zuschauerstimmen
for (const d of [...ort, ...meer]) {
  const full = d.text.replace('{ort}', 'x'.repeat(24));
  ok(full.length <= 98 && full.split(/[.!?:] /).every((x) => x.length <= 78) && !/[0-9€]/.test(d.text), `Hymne zu lang oder mit Ziffern: ${d.text}`);
  ok(['kassandra', 'weronika', 'karla', 'william', 'kevin'].includes(d.voice), `Hymne mit Stimme ${d.voice}`);
  ok(!DURCHSAGEN.some((x) => x.text === d.text), 'Hymne steht auch im Stapel der Durchsagen');
}
const data = readFileSync(new URL('../src/data.js', import.meta.url), 'utf8');
for (const u of ['https://youtu.be/15dMc9rcCLo?t=1208', 'https://youtu.be/XuR-yL3Ily0?t=1298']) ok(data.includes(u), `Quelle ${u} fehlt in data.js`);

// --- Im simulierten Stream ------------------------------------------------------------------------------------------
// jede Hymne, wie sie in jedem Ort der Karte heißt: „Wir sind in Köln“, aber „auf Sylt“ und „in der Vatikanstadt“
// (src/ortsform.js). (Bis zum 23.12.2026 schnitt der Prüfstand den Ort hinter „Wir sind in “ heraus: Auf Sylt hätte er die
// Hymne übersehen, und in der Vatikanstadt wäre er rot geworden.)
const HYMNEN = new Map(ort.flatMap((d) => places.map((p) => [fillTemplate(d.text, { ort: p.name }), p.name])));
let sung = 0;
let targets = 0;
let streams = 0;
// (Fünf Streams, und weitere, bis drei Hymnen kamen: In 13 Läufen waren es in fünf Streams drei bis acht, im Schnitt gut
// fünf. Ohne die weiteren wäre der Prüfstand rechnerisch in jeder fünften Nacht rot geworden, 22.12.2026)
for (let seed = 1; seed <= 5 || (seed <= 20 && sung < 3); seed++) {
  streams++;
  const sim = makeStream({ driver: DRIVERS.mittel, seed, endless: true });
  for (let t = 0; t < 3000; t += 0.5) sim.step(0.5);
  targets += sim.game.stats.brunnenTV;
  const h = sim.log.say.filter((x) => x.text.includes('und wir streamen in Full HD!') && x.text !== meer[0].text);
  const seen = new Set();
  for (const x of h) {
    sung++;
    const name = HYMNEN.get(x.text);
    ok(!!name, `Saat ${seed}: „${x.text}“ nennt keinen Ort der Karte`);
    ok(x.at.kind === 'stadt', `Saat ${seed}: Hymne außerhalb eines Orts (${x.at.kind})`);
    ok(x.at.target === name, `Saat ${seed}: Hymne nennt ${name}, Ziel ist ${x.at.target}`);
    ok(!x.at.tv && !x.at.charging, `Saat ${seed}: Hymne in einer Szene`);
    ok(!seen.has(name), `Saat ${seed}: Hymne zweimal für ${name}`);
    seen.add(name);
  }
}
ok(sung >= 3, `nur ${sung} Hymnen bei ${targets} Zielen`);
console.log(`  ${sung} Hymnen bei ${targets} erreichten Zielen in ${streams} Streams zu 50 min, alle im Zielort mit seinem Namen`);

// --- Auf der Fähre --------------------------------------------------------------------------------------------------
// (Code-Audit 11 R78-A8, 24.12.2026: Bis dahin meldete der Prüfstand dem Spiel mitten auf der Autobahn eine Fähre und wartete
// eine Minute auf die Hymne. Dass sie auf 5 von 15 echten Fähren erst drüben am Kai oder an Land kam, sah er nicht. Jetzt
// fährt er wirklich hinüber und schaut, wo der Wagen steht, wenn sie beginnt.)
const ortNr = (name) => places.findIndex((p) => p.name === name);
/** Ein Stream, der im Ort von beginnt, mit dem Ziel nach. Ein Funkloch gibt es nur, wenn der Prüfstand eins macht. */
function unterwegs(von, nach, driver, seed) {
  const sim = makeStream({ driver, seed, endless: true, start: places[ortNr(von)].node, place: ortNr(von) });
  const g = sim.game;
  const nv = g.navi;
  nv.opening = false;
  nv.overbid(sim.trip.s, 'Prüfstand', 10, nv.targets[ortNr(nach)]);
  g.T.funkloch = Infinity;
  return sim;
}
/** Das Ziel bleibt: kein Gebot, kein Zuschlag. In jedem Schritt. */
function zielBleibt(g) {
  g.T.bid = Math.max(g.T.bid, 99);
  g.auction.abFor = null;
  g.eco.sinceArrival = 0;
  if (g.auction.phase === 'fest') g.auction.phase = 'offen';
}
/**
 * Fährt vom Ort von aus bis eine Minute hinter die Überfahrt auf dem Weg nach nach. anBord(game): in jedem Schritt zwischen
 * Heck und Bug. Ergebnis: art der Überfahrt, die Hymnen und die bezahlten Sprachdurchsagen (kasse), je mit Zeit t und
 * wo: Meter hinter dem Übergang.
 */
function hinueber(von, nach, seed, anBord = () => {}) {
  const sim = unterwegs(von, nach, DRIVERS.zuegig, seed);
  const g = sim.game;
  let term = null;
  const stelle = () => (term ? sim.trip.s - term.s1 : -Infinity);
  const kasse = [];
  const donate = g.donate.bind(g);
  g.donate = (name, betrag, was, ...rest) => {
    if (was === 'Sprachdurchsage') kasse.push({ t: g.t, wo: stelle() });
    return donate(name, betrag, was, ...rest);
  };
  const hymnen = [];
  for (let k = 0, ende = Infinity; k < 9000 && g.t < ende; k++) {
    zielBleibt(g);
    if (!term && sim.trip.section.kind === 'term') term = sim.trip.section;
    if (Math.abs(stelle()) < TERM.ship.len) anBord(g);
    // (so lange wartete die Hymne früher)
    if (stelle() > TERM.ship.len && ende === Infinity) ende = g.t + 60;
    const n = sim.log.say.length;
    if (!sim.step(term ? 0.1 : 0.5)) break;
    for (const x of sim.log.say.slice(n)) if (x.text === meer[0].text) hymnen.push({ t: x.t, wo: stelle() });
  }
  return { art: term && term.transit, hymnen, kasse };
}
{
  let faehren = 0;
  let gehoert = 0;
  for (const [von, nach] of [['Bremerhaven', 'Helgoland'], ['Barcelona', 'Palma'], ['Kiel', 'Göteborg'], ['Stockholm', 'Helsinki']]) {
    for (let seed = 1; seed <= 3; seed++) {
      const { art, hymnen, kasse } = hinueber(von, nach, seed);
      const wer = `${von} → ${nach}, Saat ${seed}`;
      ok(art === 'faehre', `${wer}: keine Fähre, sondern ${art}`);
      faehren++;
      gehoert += hymnen.length > 0;
      ok(hymnen.length <= 1, `${wer}: ${hymnen.length} Hymnen auf einer Fähre`);
      for (const h of hymnen) {
        ok(Math.abs(h.wo) <= TERM.ship.len, `${wer}: „auf offenem Meer“ ${Math.round(h.wo)} m hinter dem Übergang, das Schiff endet bei ${TERM.ship.len} m`);
        ok(kasse.filter((x) => Math.abs(x.t - h.t) < 0.2).length === 1, `${wer}: Die Hymne spricht, aber niemand bezahlt sie`);
      }
    }
  }
  // (alle zusammen, nicht jede: Hat eben eine andere Durchsage gesprochen, etwa »Hey OMI«, kommt auf dieser Fähre keine; gemessen
  // 43 von 45)
  ok(gehoert >= faehren * 0.7, `nur auf ${gehoert} von ${faehren} Fähren die Hymne „auf offenem Meer“`);
  // Funkloch an Bord: Sie ist nicht zu hören, auch nicht danach an Land, und niemand bezahlt sie (die gewöhnlichen
  // Durchsagen des Stapels warten hier so lange: Eine, die jemand auf der Fähre kauft und die drüben spricht, ist keine
  // Hymne, 24.12.2026)
  const still = hinueber('Bremerhaven', 'Helgoland', 1, (g) => {
    g.funkloch = 2;
    g.T.durchsage = Math.max(g.T.durchsage, 5);
  });
  ok(still.art === 'faehre' && !still.hymnen.length, `Funkloch auf der ganzen Fähre, und „auf offenem Meer“ kommt ${still.hymnen.map((h) => Math.round(h.wo))} m hinter dem Übergang`);
  ok(!still.kasse.some((x) => Math.abs(x.wo) <= TERM.ship.len), 'Funkloch auf der ganzen Fähre, und jemand bezahlt die Hymne, die niemand hört');
  // nicht auf dem Autozug und nicht im Flugzeug
  for (const [von, nach, art] of [['Friedrichstadt', 'Sylt', 'zug'], ['Frankfurt am Main', 'New York City', 'flug']]) {
    const x = hinueber(von, nach, 1);
    ok(x.art === art && !x.hymnen.length, `${von} → ${nach} (${x.art}): „auf offenem Meer“`);
  }
  console.log(`  „auf offenem Meer“ auf ${gehoert} von ${faehren} Fähren, jedes Mal an Bord`);
}

// --- Gleich nach einem Funkloch -------------------------------------------------------------------------------------
// Jede Fassung lobt das Bild: „… und wir streamen in Full HD!“ (Beim Mitlesen, 24.12.2026: Sie kam auch, wenn das Bild
// eben noch weg war. Und bezahlt war sie schon, bevor sie sprach, also auch, wenn sie entfiel.)
{
  /** Mitten in Köln: tun(game) vor dem Kauf, danach(game) gleich nach ihm. Wie oft die Hymne kam und wie oft sie bezahlt wurde. */
  const inKoeln = (tun, danach = () => {}) => {
    const sim = unterwegs('Köln', 'Hamburg', DRIVERS.mittel, 1);
    const g = sim.game;
    const fahr = (sek) => {
      for (let t = 0; t < sek; t += 0.5) {
        zielBleibt(g);
        // (keine andere Durchsage dazwischen)
        g.T.durchsage = 99;
        sim.step(0.5);
      }
    };
    fahr(5);
    let bezahlt = 0;
    const donate = g.donate.bind(g);
    g.donate = (name, betrag, was, ...rest) => {
      if (was === 'Sprachdurchsage') bezahlt++;
      return donate(name, betrag, was, ...rest);
    };
    tun(g);
    // (noch spricht jemand: Zwischen Kauf und Hymne vergehen ein paar Sekunden)
    g.voiceUntil = g.t + 3;
    const n = sim.log.say.length;
    g.hymne('Köln');
    danach(g);
    fahr(20);
    ok(g.roadKind() === 'stadt', `Köln: Der Wagen ist nach 25 Sekunden nicht mehr im Ort (${g.roadKind()})`);
    return [sim.log.say.slice(n).filter((x) => HYMNEN.has(x.text)).length, bezahlt].join();
  };
  const stabil = inKoeln((g) => (g.funklochT = g.t - 90));
  ok(stabil === '1,1', `Hymne bei stabilem Bild (gekommen, bezahlt): ${stabil}`);
  const eben = inKoeln((g) => (g.funklochT = g.t - 20));
  ok(eben === '0,0', `Hymne 20 Sekunden nach einem Funkloch (gekommen, bezahlt): ${eben}`);
  const mitten = inKoeln((g) => (g.funklochT = g.t - 90), (g) => ((g.funkloch = 2), (g.funklochT = g.t)));
  ok(mitten === '0,0', `Funkloch zwischen Kauf und Hymne (gekommen, bezahlt): ${mitten}`);
}

console.log(`hymne-test: ${fails ? fails + ' Fehler' : 'alles gut'} (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
