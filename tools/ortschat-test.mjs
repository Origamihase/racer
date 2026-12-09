// Mehr Chat und sein Ortsgedächtnis (Besitzer, 08.12.2026: „Sorge für noch mehr Zeilen, die der Chat schreiben kann. Es
// sollten ungefähr 5000 werden. Achte natürlich nicht nur auf die Quantität, sonder auch auf die Qualität!“; data-chat.js,
// data-orte-chat.js, game/parts/ereignisse.js ortChat). Geprüft: der Vorrat (wie viele Zeilen, keine doppelt, jeder Ort
// und jedes Land gibt es auf der Karte, jedes Stichwort in FACTS); im Stream kommen die Zeilen eines Orts nur, wenn der
// Wagen durch ihn fährt oder er das Navi-Ziel ist (drin nur im Ort, unterwegs nur auf dem Weg dorthin), die eines Lands
// nur dort oder auf dem Weg dorthin, jede höchstens einmal, mit Pausen dazwischen; und der Zufall des Chats verschiebt
// nichts am übrigen Stream (mit und ohne Ortsgedächtnis dieselben Ziele, Durchsagen und Folgen).
//   node tools/ortschat-test.mjs
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { CHAT } from '../src/data.js';
import { CHAT_MEHR } from '../src/data-chat.js';
import { ORT_CHAT, LAND_CHAT } from '../src/data-orte-chat.js';
import { places } from '../src/map/graph.js';
import { FACTS, ORTSGEDAECHTNIS } from '../src/game/parts/ereignisse.js';
import { untag } from '../src/game/parts/stream.js';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};
const tags = (l) => (l.charCodeAt(0) === 91 ? l.slice(1, l.indexOf(']')).split(' ') : []);

// --- der Vorrat --------------------------------------------------------------------------------------------------------
const chatZeilen = Object.values(CHAT).filter(Array.isArray).flat().filter((l) => typeof l === 'string');
const ortZeilen = Object.entries(ORT_CHAT).flatMap(([key, ls]) => ls.map((l) => ({ art: 'ort', key, l })));
const landZeilen = Object.entries(LAND_CHAT).flatMap(([key, ls]) => ls.map((l) => ({ art: 'land', key, l })));
const mehr = Object.values(CHAT_MEHR).flat();
const summe = chatZeilen.length + ortZeilen.length + landZeilen.length;
{
  for (const [topf, ls] of Object.entries(CHAT_MEHR)) ok(ls.every((l) => CHAT[topf].includes(l)), `CHAT.${topf}: Zeilen aus data-chat.js fehlen`);
  // „ungefähr 5000“: mit den Zeilen aus dem Spiel selbst (Sammlung, Memes, Stammgäste …) sind es mehr
  ok(summe >= 4400, `nur ${summe} Zeilen im Chat-Vorrat`);
  const keys = new Set(places.map((p) => p.key));
  const laender = new Set(places.map((p) => p.cc));
  for (const k of Object.keys(ORT_CHAT)) ok(keys.has(k), `ORT_CHAT: Ort ${k} gibt es nicht auf der Karte`);
  for (const k of Object.keys(LAND_CHAT)) ok(k !== 'DE' && laender.has(k), `LAND_CHAT: Land ${k}`);
  const orte = [...ortZeilen, ...landZeilen];
  const texte = orte.map((z) => untag(z.l));
  ok(new Set(texte).size === texte.length, 'eine Orts- oder Länderzeile steht zweimal');
  const imChat = new Set(chatZeilen.map(untag));
  ok(texte.every((t) => !imChat.has(t)), 'eine Orts- oder Länderzeile steht auch in CHAT');
  ok(new Set(mehr).size === mehr.length, 'eine Zeile steht zweimal in data-chat.js');
  for (const l of [...chatZeilen, ...orte.map((z) => z.l)]) ok(tags(l).every((k) => k in FACTS), `unbekanntes Stichwort: ${l}`);
  // drin/unterwegs gelten nur im Ortsgedächtnis (dort setzt ortChat den Zusammenhang): anderswo fiele die Zeile nie
  ok(chatZeilen.every((l) => !tags(l).some((k) => k === 'drin' || k === 'unterwegs')), 'drin/unterwegs in CHAT');
  ok(orte.every((z) => !(tags(z.l).includes('drin') && tags(z.l).includes('unterwegs'))), 'drin und unterwegs zugleich');
  console.log(`  Vorrat: ${summe} Zeilen (CHAT ${chatZeilen.length}, davon ${mehr.length} neu aus data-chat.js · ${ortZeilen.length} Zeilen zu ${Object.keys(ORT_CHAT).length} Orten · ${landZeilen.length} zu ${Object.keys(LAND_CHAT).length} Ländern)`);
}

// --- im Stream: am rechten Ort, jede einmal, mit Pausen ----------------------------------------------------------------
const wer = new Map([...ortZeilen, ...landZeilen].map((z) => [untag(z.l), z]));
const keyOf = (i) => (i >= 0 && places[i] ? places[i].key : '');
function lauf(seed, mins) {
  const sim = makeStream({ driver: DRIVERS.mittel, seed, endless: true });
  const g = sim.game;
  const echt = g.ortChat;
  const rec = [];
  g.ortChat = function () {
    const line = echt.call(this);
    if (line) {
      const sec = sim.trip.section;
      const ziel = this.navi.target && places[this.navi.target.place] ? this.navi.target.place : -1;
      rec.push({ t: this.t, line, here: sec.kind === 'stadt' ? keyOf(sec.place) : '', ziel: keyOf(ziel), land: sim.trip.country, zielLand: ziel >= 0 ? places[ziel].cc : '' });
    }
    return line;
  };
  sim.step(mins * 60);
  return { sim, rec };
}
let gezeigt = 0;
let drinN = 0;
const orteGesehen = new Set();
for (const seed of [3, 8]) {
  const { sim, rec } = lauf(seed, 45);
  const chat = sim.log.chat;
  gezeigt += rec.length;
  for (const r of rec) {
    const z = wer.get(r.line);
    ok(!!z, `nicht aus dem Ortsgedächtnis: ${r.line}`);
    if (!z) continue;
    const tg = tags(z.l);
    orteGesehen.add(z.key);
    if (z.art === 'ort') {
      if (tg.includes('drin')) ok(r.here === z.key, `[drin] ${z.key} außerhalb (in ${r.here || '–'}): ${r.line}`);
      else if (tg.includes('unterwegs')) ok(r.ziel === z.key && r.here !== z.key, `[unterwegs] ${z.key} nicht auf dem Weg: ${r.line}`);
      else ok(r.here === z.key || r.ziel === z.key, `${z.key} weder hier noch Ziel (hier ${r.here || '–'}, Ziel ${r.ziel}): ${r.line}`);
      if (r.here === z.key) drinN++;
    } else ok(r.land === z.key || r.zielLand === z.key, `Land ${z.key} weder hier noch Ziel: ${r.line}`);
    ok(chat.filter((m) => m.text === r.line).length === 1, `nicht genau einmal im Chat: ${r.line}`);
  }
  for (let i = 1; i < rec.length; i++) ok(rec[i].t - rec[i - 1].t >= ORTSGEDAECHTNIS.drin[0] - 0.1, `zwei Ortszeilen ${(rec[i].t - rec[i - 1].t).toFixed(1)} s nacheinander`);
  // Mini Adam schreibt nicht in den Chat (Besitzer, 08.12.2026)
  ok(!chat.some((m) => m.name === 'Mini Adam' || m.badge === 'STREAMER'), 'Mini Adam schreibt in den Chat');
  if (seed === 3) for (const r of rec.slice(0, 4)) console.log(`  ${Math.round(r.t)} s ${r.here ? 'in ' + r.here + ', ' : ''}Ziel ${r.ziel || '–'} → ${wer.get(r.line)?.key}: „${r.line}“`);
}
ok(gezeigt >= 8, `in zwei Streams nur ${gezeigt} Zeilen aus dem Ortsgedächtnis`);
ok(drinN >= 2, `nur ${drinN} Zeilen in einem Ort selbst`);

// --- der Zufall des Chats: ohne Ortsgedächtnis verläuft der Stream sonst genauso -------------------------------------
{
  const spur = (sim) => JSON.stringify([sim.log.speak.map((s) => [s.t.toFixed(2), s.who, s.text]), sim.log.tv.map((x) => [x.t.toFixed(2), x.name]), sim.game.money]);
  const a = lauf(5, 20);
  const sb = makeStream({ driver: DRIVERS.mittel, seed: 5, endless: true });
  sb.game.ortChat = () => '';
  sb.step(20 * 60);
  ok(a.rec.length > 0, 'im Vergleichslauf kam keine Ortszeile');
  ok(spur(a.sim) === spur(sb), 'das Ortsgedächtnis verschiebt den übrigen Stream (Ziele, Durchsagen, Folgen, Geld)');
  ok(a.sim.log.chat.length === sb.log.chat.length, 'mit Ortsgedächtnis schreibt der Chat mehr oder weniger Zeilen');
}

console.log(`  Ortsgedächtnis: ${gezeigt} Zeilen in zwei Streams à 45 min (${drinN} im Ort selbst; ${orteGesehen.size} Orte und Länder), jede zur rechten Zeit und einmal`);
console.log(`ortschat-test: ${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);
