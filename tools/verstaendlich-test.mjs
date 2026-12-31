// Wer SkylineTV LIVE nicht kennt, versteht trotzdem, was im Spiel gesprochen wird (der Eigentümer, 29.12.2026: „Bitte prüfe die
// Dialoge im Spiel auf ihre Sinnhaftigkeit.“, „Nutze das Wissensarchiv, setze aber kein Wissen vorraus“ und „Finde den Sweetspot
// zwischen Zitat/Meme und 'unsinnig und/oder hölzern'“; Issue #652). Ob ein Satz witzig ist, hört nur ein Mensch. Geprüft wird, was
// sich zählen lässt:
//  1. Erlebnisse: Ein Akt beginnt nicht mitten im Gespräch („Dann sollen …“, „Das heißt …“), und die eigenen Verbindungssätze
//     (frei: true) bleiben die Ausnahme: höchstens einer von vieren, sonst ist es kein Zitat mehr.
//  2. Durchsagen und Sprachstudio stehen immer allein: Auch sie beginnen nicht mitten im Gespräch.
//  3. Insider: Steht eins dieser Wörter in einer Zeile, steht in derselben Zeile auch, was es ist. Dieselbe Liste für das
//     Gespräch beim Mitleidskauf hat tools/fundstuecke-test.mjs.
//  4. BrunnenTV Sport: Mini Adam antwortet immer „Training, Training, Training.“, also fragt der Reporter danach.
//   node tools/verstaendlich-test.mjs
import { installDom } from './lib/fakedom.mjs';

installDom();
const { ERLEBNISSE } = await import('../src/data-erlebnisse.js');
const { enden: alleEnden } = await import('../src/game/erlebnis.js');
const { DURCHSAGEN, STUDIO, CHAT, HEY_OMI } = await import('../src/data.js');
const { ORT_DURCHSAGEN } = await import('../src/data-orte-durchsagen.js');
const memes = await import('../src/data-memes.js');
const { SPORT } = await import('../src/game/rubriken.js');
const { untag } = await import('../src/game/parts/stream.js');

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};
/** Alle Texte in einem Vorrat, wie tief sie auch liegen */
const texte = (x) => (typeof x === 'string' ? [untag(x)] : x && typeof x === 'object' ? Object.values(x).flatMap(texte) : []);

/** So beginnt ein Satz, der auf einen anderen antwortet. („Dann zahlen Sie ihn eben mit“ ist die Antwort auf die Wahl des Spielers) */
const MITTENDRIN = /^(?:… )?(?:Das heißt|Ansonsten|Also\b|Deswegen|Deshalb|Darum|Trotzdem|Außerdem|Sonst\b(?! dauert)|Dann (?:soll|wird|war|muss|gibt|ist|kam)|Ja, das\b|Nein, das\b)/;
for (const t of ['Dann sollen nicht nur Kinder bevorteilt werden.', 'Das heißt, wir gucken gleich mal.', 'Ansonsten gibt es noch den hier.', 'Also ich nehme den.', 'Ja, das weiß ich gar nicht.']) ok(MITTENDRIN.test(t), `Gegenprobe: „${t}“ fällt nicht auf`);
for (const t of ['Dann zahlen Sie ihn eben mit.', 'Das ist ein Bulle.', 'Sonst dauert das doch zweieinhalb bis drei Stunden.', 'Alsfeld grüßt den Karton.']) ok(!MITTENDRIN.test(t), `Gegenprobe: „${t}“ fällt auf`);

// --- 1. Erlebnisse ------------------------------------------------------------------------------------------------------------
/**
 * Jeder Weg durch einen Besuch: Bei einer Entscheidung spricht nur, was gewählt ist (game/erlebnis.js schritt), nie alle Antworten zusammen
 * (Codex am PR #653: zusammengezählt blieben drei freie von acht Sätzen unbemerkt).
 */
const wege = (akte) => akte.reduce((bisher, enden) => bisher.flatMap((weg) => enden.map((ende) => [...weg, ...ende])), [[]]).map((weg) => weg.filter((s) => s.t));
/** Höchstens jeder vierte Satz ist ein eigener Verbindungssatz */
const echtGenug = (weg) => weg.length > 0 && weg.filter((s) => s.frei).length * 4 <= weg.length;
{
  const satz = (n, frei) => Array.from({ length: n }, () => ({ t: 'x', frei }));
  const probe = wege([[[...satz(3, true), ...satz(4)]], [satz(5), satz(1)]]);
  ok(probe.map((w) => w.length).join() === '12,8' && echtGenug(probe[0]) && !echtGenug(probe[1]), 'Gegenprobe: Drei freie von acht Sätzen auf einem der beiden Wege fallen nicht auf');
}
let eigene = 0;
let gesprochen = 0;
for (const [key, E] of Object.entries(ERLEBNISSE)) {
  const wahlen = Object.fromEntries(Object.entries(E.wahlen).map(([n, w]) => [n, alleEnden(w).map((d) => d.danach)]));
  for (const [name, schritte] of [...Object.entries(E.akte).map(([n, a]) => [n, a.schritte]), ...Object.entries(wahlen).flatMap(([n, ds]) => ds.map((d, i) => [`${n} ${i + 1}`, d]))]) {
    const erster = schritte.find((s) => s.t);
    ok(!erster || !MITTENDRIN.test(erster.t), `${key}, ${name}: beginnt mitten im Gespräch: „${erster?.t}“`);
  }
  // Ein Abschnitt eines Besuchs: ein Akt, eine Entscheidung oder ein Gast, der einen der Akte aus E.gaeste bekommt
  const enden = (a) => (typeof a === 'string' ? [E.akte[a].schritte] : 'gast' in a ? E.gaeste.akte.map((n) => E.akte[n].schritte) : wahlen[a.wahl]);
  E.besuche.forEach((besuch, i) => {
    const alle = besuch.flatMap((a) => enden(a).flat()).filter((s) => s.t);
    gesprochen += alle.length;
    eigene += alle.filter((s) => s.frei).length;
    wege(besuch.map(enden)).forEach((weg, j) => ok(echtGenug(weg), `${key}, Besuch ${i + 1}, Weg ${j + 1}: ${weg.filter((s) => s.frei).length} von ${weg.length} Sätzen sind nicht aus dem Stream (frei)`));
  });
}

// --- 2. Was allein steht ------------------------------------------------------------------------------------------------------
const durchsagen = [...DURCHSAGEN, ...Object.values(ORT_DURCHSAGEN).flat()].map((d) => d.text);
const studio = texte(STUDIO);
ok(durchsagen.length > 1400 && studio.length > 100, `nur ${durchsagen.length} Durchsagen und ${studio.length} Sätze des Sprachstudios`);
for (const t of [...durchsagen, ...studio]) ok(!MITTENDRIN.test(t), `beginnt mitten im Gespräch: „${t}“`);

// --- 3. Insider ---------------------------------------------------------------------------------------------------------------
// Links das Wort, rechts, woran man in derselben Zeile erkennt, worum es geht. Alle stehen heute im Spiel, sonst wäre die Zeile tot.
const ERKLAERT = {
  'Raab-Story': /Klo|musstest/, 'Fleetball-Set f': /Scheiben|spielt|fährt/, 'Fleetball-WM, mit': /Frisbee/, 'kappandramäßig': /reingekommen|erst rein/i, 'Dachs grüßt Efeu[^“]*$': /Geheim|heißt|Durchsage|grüßt (?:zurück|alle)|Tintenfisch/,
  'Atomkraftwerk': /drei Kinder/, 'Mach mich billiger': /Kaktus/, 'Elsa-Inception': /Fernseher/, Reutlingen: /fragt/, 'Sparfuchs': /billiger/, '\\bKiBa\\b': /ausgeben|Banane/, 'pro Tim\\b': /zwei Tims|zählen/,
  holgermäßig: /Was das heißt/, 'Eskalateur|die Bestie': /Adam|Walte/, 'Eva Wolke': /Adam/, Pendelipap: /Spiel/, 'Tomate (?:eins|zwei)': /Laden/, 'Money Machine': /Geldautomat/, Käsefan: /Zweitkanal/, Nussstulle: /Zuschauer/,
  Fuchsohren: /gesagt/, 'fünf Schalen': /Kontrolle|kontrolle/, 'nur eine Kanone': /Ring/, Nixen: /nichts sagen/, Physalis: /genannt|nennt/, 'Vier K': /Kanzler|Full HD/, 'mehr Züge als in Deutschland': /automat/,
};
const alle = [...durchsagen, ...studio, ...texte(CHAT), ...texte(HEY_OMI), ...texte(memes)];
for (const [wort, sinn] of Object.entries(ERKLAERT)) {
  const da = alle.filter((t) => new RegExp(wort).test(t));
  ok(da.length > 0, `„${wort}“ kommt nicht mehr vor: hier streichen`);
  for (const t of da) ok(sinn.test(t), `„${wort}“ versteht nur, wer den Stream kennt: „${t}“`);
}

// --- 4. BrunnenTV Sport -------------------------------------------------------------------------------------------------------
ok(SPORT.antwort.every((t) => /Training/.test(t)), `BrunnenTV Sport: Die Antwort ist „${SPORT.antwort}“, dann passen die Fragen hier nicht mehr`);
for (const t of SPORT.fragen) ok(/\?$/.test(t) && /vorbereite|\bbereiten\b|trainier|in Form|fit\b/i.test(t), `BrunnenTV Sport: Auf „${t}“ ist „${SPORT.antwort[0]}“ keine Antwort`);

console.log(`Verständlich: ${gesprochen} Sätze in ${Object.keys(ERLEBNISSE).length} Erlebnissen, ${eigene} davon eigene Verbindungssätze · ${durchsagen.length} Durchsagen und ${studio.length} Sätze des Sprachstudios stehen allein · ${Object.keys(ERKLAERT).length} Insider mit Erklärung`);
console.log(`verstaendlich-test: ${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);
