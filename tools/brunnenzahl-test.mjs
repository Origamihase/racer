// Prüfstand: Eine Zahl vor „Brunnen“ zählt Brunnen, eine Zahl vor „Folge(n)“ zählt Folgen.
// Der Eigentümer, 19.12.2026 (Antwort auf Code-Audit 11, Runde 4, Frage 1): „ja, wenn die Anzahl von Brunnen genannt
// wird, soll auch die Anzahl an Brunnen gezählt werden. Wenn die Anzahl an Folgen genannt wird, soll die Anzahl an
// Folgen gezählt werden.“ Vorher sagten das Sprachstudio („{n} Brunnen haben wir schon besucht“, „Ein neuer Brunnen fürs
// Album. Nummer {n}.“), die Stammgäste („{b} Brunnen hab ich jetzt mit dir gesehen“, „Brunnen Nummer {b}“) und Herrn
// Schönnbruns Suche im Album („6 Brunnen gesehen“) die Zahl der Folgen: Sechs Folgen in Fulda waren „6 Brunnen“.
//   1. Quelltext: Jede Vorlage mit einem Platzhalter an „Brunnen“ nimmt {brunnenZahl}, keine an „Folge(n)“; jede Stelle,
//      die eine berechnete Zahl vor „Brunnen“ schreibt, steht unten mit dem, was sie zählt (eine neue fällt auf).
//   2. Sprachstudio, Stammgäste, Suche im Album: sechs Folgen an einem Brunnen, dann an drei – jede Zahl vor „Brunnen“
//      ist die Zahl verschiedener Brunnen, jede vor „Folgen“ die der Folgen.
//   3. Spielstand der Stammgäste: Ein Stand von vorher bekommt seine Brunnen, soweit sie sicher sind.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STUDIO, STAMM, STAMM_LINES } from '../src/data.js';
import { places } from '../src/map/graph.js';
import { addEpisode, albumOf, albumCounts } from '../src/game/album.js';
import { startMemory, episodeMemory } from '../src/game/gedaechtnis.js';
import { Stammgaeste, cleanStamm, STAMM_CFG } from '../src/game/stamm.js';
import { sucheLines } from '../src/ui/album.js';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
};
const SRC = fileURLToPath(new URL('../src/', import.meta.url));

// --- 1. Quelltext -------------------------------------------------------------------------------------------------------
// Stellen, die eine berechnete Zahl vor „Brunnen“ schreiben (${…} oder + ' Brunnen'), und was sie zählen. Eine neue Stelle
// gehört hierher, mit dem Beleg, dass sie Brunnen zählt (nicht Folgen).
const BERECHNET = {
  'game/album.js': ['${missing} Brunnen'], // missingLine: Orte der Karte ohne Folge (albumCounts.missing)
  'ui/album.js': ['${fmtNum(c.total)} Brunnen', "fmtNum(b) + ' Brunnen'"], // Chip „x von y Brunnen“ (c.fountains), Suche (albumCounts)
  'ui/menus.js': ['${fmtNum(towns)} Brunnen'], // Abspann: verschiedene Orte des Streams (towns)
};
{
  const walk = (d) => readdirSync(d).flatMap((f) => {
    const p = join(d, f);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.js') ? [p] : [];
  });
  // („Ein neuer Brunnen fürs Album. Nummer {n}.“: die Nummer im Satz danach gehört zum Brunnen)
  const platz = /(?<!\$)(\{\w+\})\.?\s*Brunnen\b(?![-\w])|Brunnen\s+(?:Nummer\s+|Nr\.\s*)?(\{\w+\})|Brunnen\b[^.!?'"`]*[.!?]\s*Nummer\s+(\{\w+\})/g;
  const folge = /(?<!\$)(\{\w+\})\.?\s*Folgen?\b(?![-\w])|Folgen?\s+(?:Nummer\s+|Nr\.\s*)?(\{\w+\})|Folgen?\b[^.!?'"`]*[.!?]\s*Nummer\s+(\{\w+\})/g;
  const code = /(\$\{[^}]+\}\.?\s*Brunnen\b(?![-\w]))|([\w.()]+\s*\+\s*' Brunnen')/g;
  const gefunden = {};
  let vorlagen = 0;
  for (const f of walk(SRC)) {
    const rel = relative(SRC, f);
    for (const [i, l] of readFileSync(f, 'utf8').split('\n').entries()) {
      if (/^\s*(\/\/|\*|\/\*)/.test(l)) continue;
      for (const m of l.matchAll(platz)) {
        vorlagen++;
        const p = m[1] || m[2] || m[3];
        ok(p === '{brunnenZahl}', `${rel}:${i + 1}: „${m[0]}“ – eine Zahl vor „Brunnen“ ist {brunnenZahl} (verschiedene Brunnen)`);
      }
      for (const m of l.matchAll(folge)) {
        vorlagen++;
        const p = m[1] || m[2] || m[3];
        ok(p !== '{brunnenZahl}', `${rel}:${i + 1}: „${m[0]}“ – eine Zahl vor „Folge“ zählt Folgen, nicht Brunnen`);
      }
      for (const m of l.matchAll(code)) (gefunden[rel] ||= []).push(m[0].trim());
    }
  }
  ok(vorlagen >= 15, `Vorlagen mit Zahl an Brunnen/Folge: nur ${vorlagen} gefunden – sucht der Prüfstand noch?`);
  for (const [rel, list] of Object.entries(gefunden)) {
    for (const s of list) ok((BERECHNET[rel] || []).includes(s), `${rel}: „${s}“ – neue Stelle mit berechneter Zahl vor „Brunnen“: Zählt sie Brunnen? Dann in BERECHNET eintragen`);
  }
  for (const [rel, list] of Object.entries(BERECHNET)) {
    for (const s of list) ok((gefunden[rel] || []).includes(s), `${rel}: „${s}“ steht nicht mehr im Quelltext – BERECHNET nachziehen`);
  }
  // die Vorlagen, die die Zahl verschiedener Brunnen brauchen, gibt es (sonst prüft Teil 2 nichts)
  ok(STUDIO.memory.album.some((l) => l.includes('{brunnenZahl} Brunnen')) && STUDIO.memory.neu.some((l) => l.includes('Nummer {brunnenZahl}')), 'Vorlagen des Studios mit {brunnenZahl} fehlen');
  ok(STAMM_LINES.folge.rundBrunnen?.length && STAMM_LINES.folge.zaehlt.every((l) => l.includes('{brunnenZahl}')), 'Vorlagen der Stammgäste mit {brunnenZahl} fehlen');
}

// --- 2. Die Zahlen ------------------------------------------------------------------------------------------------------
const idx = (key) => places.findIndex((p) => p.key === key);
const FULDA = idx('Fulda');
const KASSEL = idx('Kassel');
const HANAU = idx('Hanau');
ok(FULDA >= 0 && KASSEL >= 0 && HANAU >= 0, 'Orte Fulda, Kassel, Hanau fehlen auf der Karte');
const album = (orte) => {
  const save = { upgrades: {}, best: {} };
  for (const [i, p] of orte.entries()) addEpisode(save, { place: p, t: 1000, clock: 600 + i, roll: 1 });
  return save;
};
// Zahlen vor „Brunnen“ und vor „Folge(n)“ in einem Satz
const zahlen = (text) => ({
  brunnen: [...text.matchAll(/(\d+)\.?\s*Brunnen\b|Brunnen\s+(?:Nummer\s+)?(\d+)|Brunnen\b[^.!?]*[.!?]\s*Nummer\s+(\d+)/g)].map((m) => Number(m[1] || m[2] || m[3])),
  folgen: [...text.matchAll(/(\d+)\s*Folgen?\b|Folge\s+(?:Nummer\s+)?(\d+)/g)].map((m) => Number(m[1] || m[2])),
});
{
  // a) Sprachstudio, Gruß zu Beginn: sechs Folgen in Fulda – nie „6 Brunnen“; sechs Folgen an drei Brunnen – „3 Brunnen“
  for (const [name, orte, B] of [['6 × Fulda', Array(6).fill(FULDA), 1], ['4 × Fulda, Kassel, Hanau', [FULDA, FULDA, FULDA, FULDA, KASSEL, HANAU], 3]]) {
    const save = album(orte);
    ok(albumCounts(albumOf(save)).fountains === B, `${name}: ${albumCounts(albumOf(save)).fountains} Brunnen im Album, erwartet ${B}`);
    const saetze = new Set();
    for (let r = 1; r <= 24; r++) saetze.add(startMemory({ ...save, stats: { runs: r } }));
    const text = [...saetze].join(' ');
    const z = zahlen(text);
    ok(z.brunnen.every((n) => n === B), `${name}: Das Studio nennt ${z.brunnen.join(', ')} Brunnen (${B} verschiedene): ${text}`);
    ok(z.folgen.length && z.folgen.every((n) => n === 6), `${name}: Das Studio nennt ${z.folgen.join(', ')} Folgen (6): ${text}`);
    if (B >= 3) ok(z.brunnen.length > 0, `${name}: Der Satz mit den Brunnen kommt nie: ${text}`);
  }
  // b) Sprachstudio nach einer Folge: ein neuer Brunnen, sechste Folge (n % 3 = 0) – Nummer 2 im Album, nicht 6
  {
    const save = album([FULDA, FULDA, FULDA, FULDA, FULDA]);
    const e = addEpisode(save, { place: KASSEL, t: 1000, clock: 700, roll: 1 });
    const memo = episodeMemory(save, e, 'Kassel') || '';
    const z = zahlen(memo);
    ok(z.brunnen.length === 1 && z.brunnen[0] === 2 && z.folgen.every((n) => n === 6), `Neuer Brunnen nach sechs Folgen: ${memo}`);
  }
  // c) Suche im Album (Herr Schönnbrun): „einen Brunnen gesehen, in 6 Folgen“
  {
    const L1 = sucheLines(albumOf(album(Array(6).fill(FULDA))), { stats: { reiseKm: 50 } });
    ok(/einen Brunnen gesehen, in 6 Folgen/.test(L1.weg), `Suche nach 6 Folgen in Fulda: ${L1.weg}`);
    const L3 = sucheLines(albumOf(album([FULDA, KASSEL, HANAU])), { stats: { reiseKm: 50 } });
    ok(/3 Brunnen gesehen[.:]/.test(L3.weg) && !/Folge/.test(L3.weg), `Suche nach drei Folgen an drei Brunnen: ${L3.weg}`);
  }
  // d) Stammgäste: viele Streams, jede Folge in einem der Orte; jede Zahl vor „Brunnen“ ist die der verschiedenen Brunnen,
  // die der Gast mit Mini Adam gesehen hat, jede vor „Folge“ die seiner Folgen (Stand bei der Folge)
  for (const [name, orte] of [['nur Fulda', ['Fulda']], ['Fulda und Kassel', ['Fulda', 'Kassel', 'Fulda']], ['sieben Orte', ['Fulda', 'Kassel', 'Hanau', 'Gifhorn', 'Mainz', 'Siegen', 'Trier']]]) {
    const queue = [];
    const said = [];
    const g = { t: 0, save: { stamm: {} }, later: (at, fn) => queue.push({ at, fn }), chat: (text, who) => said.push({ text, who }) };
    const st = new Stammgaeste(g);
    let falsch = 0;
    let brunnenSaetze = 0;
    for (let k = 0; k < 40; k++) {
      queue.length = 0;
      said.length = 0;
      st.reset(500 + k);
      for (let i = 0; i < 4; i++) {
        st.episode(orte[(k * 4 + i) % orte.length]);
        // Stand jetzt, wie die Sätze ihn sehen (sie kommen später, mit den Zahlen dieser Folge)
        const stand = Object.fromEntries(st.here.map((s) => [s.name, { b: g.save.stamm[s.name].b, f: new Set(g.save.stamm[s.name].brunnen).size }]));
        for (const q of queue.splice(0)) q.fn();
        for (const s of said.splice(0)) {
          const z = zahlen(s.text);
          const w = stand[s.who];
          if (!w) continue;
          if (z.brunnen.length) brunnenSaetze++;
          if (z.brunnen.some((n) => n !== w.f) || z.folgen.some((n) => n !== w.b)) {
            falsch++;
            if (falsch <= 3) console.log(`    ${name}: ${s.who} (${w.b} Folgen, ${w.f} Brunnen): ${s.text}`);
          }
        }
      }
    }
    ok(falsch === 0, `Stammgäste (${name}): ${falsch} Sätze mit falscher Zahl`);
    if (orte.length >= 7) ok(brunnenSaetze > 0, `Stammgäste (${name}): kein Satz zählt Brunnen – prüft der Teil noch etwas?`);
  }
}

// --- 3. Spielstand der Stammgäste ---------------------------------------------------------------------------------------
{
  const [a, b, c, d] = STAMM.map((s) => s.name);
  const voll = Array.from({ length: STAMM_CFG.towns }, (_, i) => 'Ort' + i);
  const clean = cleanStamm({
    [a]: { n: 3, m: 3, b: 9, towns: ['Fulda', 'Kassel'] }, // vor dem 19.12.: wenige Orte – das sind alle
    [b]: { n: 9, m: 9, b: 40, towns: voll }, // viele Folgen, die Liste ist voll – wie viele Brunnen, ist nicht zu wissen
    [c]: { n: 9, m: 9, b: STAMM_CFG.towns, towns: voll }, // so viele Folgen wie Plätze: nichts ging verloren
    [d]: { n: 2, m: 2, b: 5, towns: ['Fulda'], brunnen: ['Fulda', 'Kassel', 'Fulda', 7, ''] },
  });
  ok(JSON.stringify(clean[a].brunnen) === '["Fulda","Kassel"]', `alter Stand, wenige Orte: ${JSON.stringify(clean[a])}`);
  ok(clean[b].brunnen === null, `alter Stand, volle Liste nach vielen Folgen: ${JSON.stringify(clean[b].brunnen)}`);
  ok(Array.isArray(clean[c].brunnen) && clean[c].brunnen.length === STAMM_CFG.towns, `alter Stand, so viele Folgen wie Plätze: ${JSON.stringify(clean[c].brunnen)}`);
  ok(JSON.stringify(clean[d].brunnen) === '["Fulda","Kassel"]', `neuer Stand: ${JSON.stringify(clean[d].brunnen)}`);
  ok(cleanStamm(JSON.parse(JSON.stringify(clean)))[b].brunnen === null, 'unbekannt (null) übersteht Speichern und Laden nicht');
  // ein Gast mit unbekannter Zahl nennt keine Zahl von Brunnen, zählt aber weiter Folgen
  const queue = [];
  const said = [];
  const g = { t: 0, save: { stamm: { [b]: clean[b] } }, later: (at, fn) => queue.push({ at, fn }), chat: (text, who) => said.push({ text, who }) };
  const st = new Stammgaeste(g);
  for (let k = 0; k < 60; k++) {
    st.reset(900 + k);
    if (!st.here.some((s) => s.name === b)) continue;
    st.here = st.here.filter((s) => s.name === b);
    st.episode('Neustadt' + k);
  }
  for (const q of queue) q.fn();
  const mit = said.filter((s) => s.who === b && zahlen(s.text).brunnen.length);
  ok(g.save.stamm[b].brunnen === null && mit.length === 0, `Gast mit unbekannter Zahl: ${mit.map((s) => s.text).join(' / ')}`);
}

console.log(`brunnenzahl-test: ${fails ? fails + ' Fehler' : 'alles gut'} (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
