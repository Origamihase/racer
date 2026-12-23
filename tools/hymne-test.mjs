// Prüfstand SkylineTV-Hymne als Sprachdurchsage (Besitzer, 08.12.2026, Idee 6 aus dem Wissensarchiv): Adams Reim „Wir
// sind in {Ort} und wir streamen in Full HD“ (Nürnberg 2018 und weitere Streams) kommt als gekaufte Durchsage kurz nach
// dem Ortsschild des Navi-Ziels (eigener Kauf, data.js HYMNE) – mit dem richtigen Ortsnamen, nur im Ort, höchstens einmal je Ziel –, und nach einer
// Fähre heißt sie „Wir sind auf offenem Meer und wir streamen in Full HD“.
// node tools/hymne-test.mjs
import { readFileSync } from 'node:fs';
import { HYMNE, DURCHSAGEN, fillTemplate } from '../src/data.js';
import { places } from '../src/map/graph.js';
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

// --- Nach der Fähre -------------------------------------------------------------------------------------------------
{
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 9, endless: true });
  sim.step(60);
  const g = sim.game;
  // (wartet schon eine gekaufte Durchsage oder hält Lava die Lücke frei, gibt es keine Hymne: erst, wenn sie gesprochen
  // haben; in einer Szene auch nicht)
  const frei = () => !g.ds.pending && !g.tv && !g.charging && !g.automat && g.t >= (g.dsHold || 0);
  // (sie wartet bis zu 60 s auf eine ruhige Lücke, extraDurchsage wait. Manchmal kommt keine, etwa wenn das Sprachstudio
  // gerade die fünf Jobs vorliest und danach noch mehr zu sagen hat; dann entfällt sie, und es kommt die nächste Fähre.
  // Rüttel-Probe, 23.12.2026, Verschiebung 59)
  let said = null;
  for (let faehre = 0; faehre < 3 && !said; faehre++) {
    for (let t = 0; t < 600 && !frei(); t += 0.5) sim.step(0.5);
    ok(frei(), 'Fähre: keine ruhige Fahrt zum Prüfen');
    g.onTrip({ type: 'transit', kind: 'faehre', from: 0, to: 1, sec: null });
    for (let t = 0; t < 61 && !said; t += 0.5) {
      sim.step(0.5);
      said = sim.log.say.find((x) => x.text === meer[0].text) || null;
    }
  }
  ok(!!said, 'nach drei Fähren keine Hymne „auf offenem Meer“, jedes Mal 60 s gewartet');
  const n = sim.log.say.filter((x) => x.text === meer[0].text).length;
  g.onTrip({ type: 'transit', kind: 'zug', from: 0, to: 1, sec: null });
  sim.step(60);
  ok(sim.log.say.filter((x) => x.text === meer[0].text).length === n, 'Hymne „auf offenem Meer“ nach dem Autozug');
}

console.log(`hymne-test: ${fails ? fails + ' Fehler' : 'alles gut'} (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
