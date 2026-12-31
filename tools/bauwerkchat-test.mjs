// Prüfung: Kommt am Brunnenplatz ein Bauwerk ins Bild, für das der Ort bekannt ist, schreibt der Chat etwas dazu
// (data-bauwerke-chat.js, game/parts/ereignisse.js ortChat). Geprüft wird: Jeder Ort mit solchen Zeilen hat auch das Bauwerk;
// die erste kommt, sobald man es sieht, davor und danach kommt keine; sie steht nirgends sonst. Ein Bauwerk ohne Zeile ist
// kein Fehler, nur ein Hinweis: Wer eins baut, muss dazu nichts erfinden.
//   node tools/bauwerkchat-test.mjs
import { makeStream } from './stream-sim.mjs';
import { CHAT } from '../src/data.js';
import { ORT_CHAT, LAND_CHAT } from '../src/data-orte-chat.js';
import { MARKT_CHAT, MARKT_CHAT_ALLE, marktChat } from '../src/data-weihnachtsmarkt.js';
import { BAUWERK_CHAT } from '../src/data-bauwerke-chat.js';
import { landmarkFor } from '../src/world/kit/landmarks.js';
import { places } from '../src/map/graph.js';
import { BAUWERK_NAH, FACTS, MARKT_NAH, ORTSGEDAECHTNIS } from '../src/game/parts/ereignisse.js';
import { untag } from '../src/game/parts/stream.js';
import { kern } from '../src/game/durchsagen.js';
import { nichtsNeues } from '../src/game/erzaehlt.js';

let failed = 0;
const ok = (bedingung, text) => {
  if (bedingung) return;
  failed++;
  console.error('FEHLER: ' + text);
};
const orte = Object.keys(BAUWERK_CHAT);
const zeilen = Object.values(BAUWERK_CHAT).flat();

// --- der Vorrat ------------------------------------------------------------------------------------------------------
{
  // Bekannte Bauwerke (ortsbild-bau.js bauwerk) halten den Platz vor sich frei, daran erkennt man sie
  const gebaut = places.filter((p) => landmarkFor(p).some((m) => m.frei === true)).map((p) => p.key);
  for (const ort of orte) ok(gebaut.includes(ort), `${ort}: Der Chat erzählt von einem Bauwerk, das dort nicht steht`);
  const stumm = gebaut.filter((ort) => !orte.includes(ort));
  if (stumm.length) console.log(`  Hinweis: Zum Bauwerk am Brunnenplatz fällt dem Chat noch nichts ein: ${stumm.join(', ')}`);
  const andere = [CHAT, ORT_CHAT, LAND_CHAT, MARKT_CHAT].flatMap((topf) => Object.values(topf).filter(Array.isArray).flat()).concat(MARKT_CHAT_ALLE);
  const sonst = new Set(andere.filter((l) => typeof l === 'string').map(untag));
  ok(new Set(zeilen.map(untag)).size === zeilen.length && !zeilen.some((l) => sonst.has(untag(l))), 'eine Zeile zu einem Bauwerk steht zweimal im Chat');
  for (const l of zeilen) {
    ok([...untag(l)].length <= 95, `zu lang (${[...untag(l)].length}): ${l}`);
    ok(l === untag(l) || l.slice(1, l.indexOf(']')).split(' ').every((k) => k in FACTS), `unbekanntes Stichwort: ${l}`);
    // Das Bauwerk steht das ganze Jahr: Redet eine Zeile von einem Fest, sagt sie dazu, in welchem Jahr das war. (Audit 11
    // R80-A14, 30.12.2026: Vor dem Dom in Speyer las man auch im Juli, das sei „der einzige Weihnachtsmarkt, der noch offen hat“)
    ok(!/weihnacht|advent|silvester|neujahr|\bostern|karneval|fasching|fastnacht|halloween/i.test(l) || /\b20\d\d\b/.test(l), `ein Fest ohne Jahr: ${l}`);
  }
}

// --- im Spiel: Der Wagen steht weg Meter vor der Mitte des Platzes ---------------------------------------------------
const g = makeStream({ seed: 3, endless: true }).game;
const sommer = Date.UTC(2026, 6, 15);
const lage = (key, weg, t = sommer) => {
  const i = places.findIndex((p) => p.key === key);
  const section = { kind: 'stadt', place: i, s0: 0, s1: 1200, spotS: 700 };
  g.streamT = t;
  g.navi.target = null;
  g.world.trip = () => ({ section, s: section.spotS - weg, country: places[i].cc });
};
/** Die Zeilen, die der Chat dort in n Anläufen schreibt, zwischen zweien liegt mehr als seine längste Pause. */
const schreibt = (n) => Array.from({ length: n }, () => {
  g.t += ORTSGEDAECHTNIS.ziel[1] + 1;
  return g.ortChat();
}).filter(Boolean);
const nurHier = new Set(zeilen.map(untag));
for (const ort of orte) {
  const eigene = BAUWERK_CHAT[ort].map(untag);
  // Eben erst hat er sich an etwas anderes erinnert: Die erste Zeile zum Bauwerk wartet nicht auf das Ende der Pause
  for (const weg of [BAUWERK_NAH.vor - 5, 60, -BAUWERK_NAH.nach + 5]) {
    lage(ort, weg);
    g.ortReset();
    g.ortChatT = g.t + 30;
    const erste = g.ortChat();
    ok(eigene.includes(erste), `${ort}, ${weg} m davor: Der Chat schreibt zuerst „${erste}“`);
    ok(g.ortChat() === '', `${ort}: zwei Zeilen ohne Pause`);
  }
  // (nachts, dann gilt auch „Zu dunkel?“ …)
  lage(ort, 60);
  g.clock = 23 * 60;
  g.ortReset();
  const alle = schreibt(80);
  // (oder sie wartet auf einen anderen Stream: Was sie erzählt, stand gerade schon da, erzaehlt.js – die 57 Figuren in Trondheim)
  const wartet = (l) => alle.some((a) => nichtsNeues(kern(l, ort), kern(a, ort)));
  ok(eigene.every((l) => alle.filter((x) => x === l).length === 1 || (!alle.includes(l) && wartet(l))), `${ort}: Nicht jede Zeile zum Bauwerk kommt genau einmal`);
  ok(eigene.every((l) => alle.indexOf(l) < eigene.length), `${ort}: Eine Zeile zum Bauwerk kommt erst nach den anderen über den Ort`);
  // (… und mittags nicht: Code-Audit 11 R83-A60, 31.12.2026)
  g.clock = 12 * 60;
  g.ortReset();
  const mittags = schreibt(80);
  ok(!mittags.some((l) => /^Zu dunkel\?/.test(l)), `${ort}: Mittags fragt der Chat „${mittags.find((l) => /^Zu dunkel\?/.test(l))}“`);
  for (const [wo, weg] of [['davor', BAUWERK_NAH.vor + 5], ['dahinter', -BAUWERK_NAH.nach - 5]]) {
    lage(ort, weg);
    g.ortReset();
    const falsch = schreibt(40).filter((l) => nurHier.has(l));
    ok(!falsch.length, `${ort}, ${wo}: ${falsch}`);
  }
}
// Ohne Bauwerk bleibt alles beim Alten (gesucht, nicht genannt: In Würzburg, das hier stand, steht seit dem 30.12.2026 die Residenz)
const ohne = places.find((p) => !orte.includes(p.key) && ORT_CHAT[p.key]?.length > 3).key;
lage(ohne, 60);
g.ortReset();
const dort = schreibt(40);
ok(dort.length && !dort.some((l) => nurHier.has(l)), `in ${ohne} erzählt der Chat von einem Bauwerk aus einem anderen Ort`);
// Steht am selben Platz ein Weihnachtsmarkt (bisher an keinem dieser Orte, darum hier zur Probe): Erst kommt das Bauwerk ins
// Bild, dann der Markt, und beide Male wartet der Chat nicht
{
  const probe = 'Das Bauwerk zur Probe';
  const advent = Date.UTC(2026, 11, 20);
  BAUWERK_CHAT.Köln = [probe, probe + ' 2'];
  lage('Köln', BAUWERK_NAH.vor - 5, advent);
  g.ortReset();
  ok(g.ortChat().startsWith(probe), 'Köln: Vor dem Weihnachtsmarkt sagt der Chat nichts zum Bauwerk');
  lage('Köln', MARKT_NAH.vor - 5, advent);
  const amMarkt = g.ortChat();
  ok(marktChat('Köln').map(untag).includes(amMarkt), `Köln: Am Weihnachtsmarkt schreibt der Chat „${amMarkt}“`);
  delete BAUWERK_CHAT.Köln;
}

if (failed) {
  console.log(`bauwerkchat-test: ${failed} Fehler`);
  process.exit(1);
}
console.log(`Chat zu den Bauwerken: ${zeilen.length} Zeilen zu ${orte.length} Orten, jede kommt genau dann, wenn das Bauwerk im Bild ist`);
