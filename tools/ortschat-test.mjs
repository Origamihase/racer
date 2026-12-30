// Mehr Chat und sein Ortsgedächtnis (Besitzer, 08.12.2026: „Sorge für noch mehr Zeilen, die der Chat schreiben kann. Es
// sollten ungefähr 5000 werden. Achte natürlich nicht nur auf die Quantität, sonder auch auf die Qualität!“; data-chat.js,
// data-orte-chat.js, game/parts/ereignisse.js ortChat). Geprüft: der Vorrat (wie viele Zeilen, keine doppelt, jeder Ort
// und jedes Land gibt es auf der Karte, jedes Stichwort in FACTS); im Stream kommen die Zeilen eines Orts nur, wenn der
// Wagen durch ihn fährt oder er das Navi-Ziel ist (drin nur im Ort, unterwegs nur auf dem Weg dorthin), die eines Lands
// nur dort oder auf dem Weg dorthin, jede höchstens einmal, mit Pausen dazwischen; und der Zufall des Chats verschiebt
// nichts am übrigen Stream (mit und ohne Ortsgedächtnis dieselben Ziele, Durchsagen und Folgen). Die Uhr der Prüfstände
// steht im November: An einem Weihnachtsmarkt kommen auch dessen Zeilen (data-weihnachtsmarkt.js, weihnachtsmarkt-test).
// An einem Bauwerk, für das der Ort bekannt ist, kommen dessen Zeilen (data-bauwerke-chat.js, bauwerkchat-test).
//   node tools/ortschat-test.mjs
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { CHAT, viewerName } from '../src/data.js';
import { CHAT_MEHR } from '../src/data-chat.js';
import { ORT_CHAT, LAND_CHAT } from '../src/data-orte-chat.js';
import { MARKT_ORTE, MARKT_CHAT, MARKT_CHAT_ALLE } from '../src/data-weihnachtsmarkt.js';
import { BAUWERK_CHAT } from '../src/data-bauwerke-chat.js';
import { MEME_CHAT } from '../src/data-memes.js';
import { places } from '../src/map/graph.js';
import { FACTS, ORTSGEDAECHTNIS } from '../src/game/parts/ereignisse.js';
import { untag } from '../src/game/parts/stream.js';
import { nichtsNeues } from '../src/game/erzaehlt.js';
import { kern } from '../src/game/durchsagen.js';
import { ANDENKEN, andenkenAm } from '../src/data-andenken.js';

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
  // „hier“ und „dieses Dorf“ stimmen nur, solange der Wagen dort fährt: Eine Zeile ohne drin kommt auch auf der ganzen
  // Fahrt dorthin. Und keine schickt den Wagen in eine Richtung: Wohin es hinter dem Ort geht, bestimmt der Chat. Was
  // jemand in „…“ gesagt hat, zählt nicht. (Code-Audit 11 R61-I5, 22.12.2026: mitten in einer anderen Stadt „Dieses Dorf
  // heißt Rex.“, vor der Grenze „Schweiz! Adam spricht hier Hochdeutsch“, auf dem Weg „hierher gelotst“, „Ab Ellwangen
  // Richtung Süden!“)
  const falschDa = (l, ort = '') => {
    const t = untag(l).replace(/„[^“]*“/g, '');
    if (!tags(l).includes('drin') && /(?<!\p{L})(?:hier|hierher|hergelotst|diese[rms]? (?:\p{Ll}+ )?(?:Dorf|Ort|Stadt|Insel))(?!\p{L})/iu.test(t)) return 'zeigt auf den Ort, kommt aber auch auf dem Weg dorthin';
    // (… und die Hymne singt er erst dort, wo sie sagt, dass wir sind. Mit einem Jahr oder Adam davor erzählt die Zeile von
    // damals. Code-Audit 11 R81-A30, 31.12.2026: „Wir sind in Bad Malente-Gremsmühlen und streamen in Full HD“ kurz hinter
    // der Fähre in Kiel, „Alle mitsingen“ mit Ingolstadt schon auf der Autobahn. „Heute ist der Brunnen dran“ gilt, solange
    // seine Folge noch aussteht)
    const da = l.match(/(?<!\p{L})(?:(?:[Ww]ir (?:sind|sitzen)|[Ii]ch bin)(?: ja)? in|[Ww]illkommen aus)(?: der [\p{L}-]+)? (?:Bad )?(\p{Lu}\p{L}+)/u);
    if (da && ort.includes(da[1]) && !tags(l).includes('drin') && !/\d{4}|Adam/.test(t)) return 'sagt, wir seien schon dort, kommt aber auch auf dem Weg dorthin';
    if (!tags(l).includes('vorfolge') && /(?<!\p{L})Heute (?:geht|ist der \p{L}*[Bb]runnen)/u.test(t)) return 'kündigt eine Folge an, die schon vorbei sein kann';
    if (t.split(/[.!?]+ /).some((s) => /^(?:Ab|Von|Weiter|Jetzt|Gleich) (?:.* )?Richtung /.test(s) && !/ (?:ging|fuhr|kam|lief|startete)/.test(s))) return 'behauptet eine Fahrtrichtung';
    return '';
  };
  for (const z of orte) ok(!falschDa(z.l, z.key), `${z.key}: die Zeile ${falschDa(z.l, z.key)}: ${z.l}`);
  // … und dasselbe gilt für die Memes zu einem Ort (data-memes.js; ihr Stichwort gilt, wenn er das Navi-Ziel ist oder der
  // Wagen durch ihn fährt). Was sonst „hier“ sagt, meint die Straße, auf der er gerade ist: Ein Fischbrötchen kostet nur im
  // Ort etwas. (Code-Audit 11 R70-A14, 23.12.2026: „Hier saß Adam früher im Studiopublikum“ stand auf der ganzen Fahrt nach
  // Köln im Chat)
  // (nicht aber nicht…, etwa nichtinnsbruck: überall sonst)
  const ortsTag = (k) => /(?<!!)\bhier\(g, /.test(String(FACTS[k]));
  const memes = MEME_CHAT.filter((l) => tags(l).some(ortsTag));
  ok(memes.length > 30, `nur ${memes.length} Memes zu einem Ort – prüft der Abschnitt noch?`);
  for (const l of memes) ok(!falschDa(l), `Meme: die Zeile ${falschDa(l)}: ${l}`);
  ok(MEME_CHAT.some((l) => /Was kostet hier/.test(l)) && MEME_CHAT.every((l) => !/Was kostet hier/.test(l) || tags(l).includes('ort')), 'Nach dem Preis eines Fischbrötchens fragt der Chat auch auf der Autobahn');
  // „Gleich“ heißt gleich: Was die nächsten Augenblicke ankündigt, kommt nur im Ort oder in der letzten Minute davor
  // (nah). Für ein ganzes Land geht das nie, und nicht überall dort ist Grenznähe. (R61-I6: „Grenznähe Schweiz: gleich
  // springt das Handy wieder …“ kam in Bern und auf dem Weg in die Schweiz schon in Hamburg; es war in Konstanz)
  const falschGleich = (z) => /(?<!\p{L})(?:Grenznähe|[Gg]leich (?:springt|kommt|sind|ist|[A-ZÄÖÜ]))/u.test(untag(z.l).replace(/„[^“]*“/g, '')) && (z.art === 'land' || !tags(z.l).some((k) => k === 'drin' || k === 'nah'));
  for (const z of orte) ok(!falschGleich(z), `${z.key}: die Zeile kündigt etwas an, das dort nicht gleich kommt: ${z.l}`);
  for (const [art, l, falsch] of [['land', 'Grenznähe Schweiz: gleich springt das Handy', true], ['ort', '[unterwegs] Gleich Buxtehude.', true], ['ort', '[unterwegs nah] Gleich Buxtehude.', false], ['ort', '[drin] Gleich kommt das Bankenviertel', false], ['land', 'Japan: Da stürmen gleich drei Leute los', false]]) ok(falschGleich({ art, l }) === falsch, `Gegenprobe: „${l}“`);
  for (const l of ['Dieses Dorf heißt Rex.', '[unterwegs] Der Chat hat Adam hierher gelotst', 'Schweiz! Adam spricht hier Hochdeutsch', 'Ab Ellwangen Richtung Süden! Der Chat weiß ja, wo Süden ist', 'Alle mitsingen: „Wir sind in Ingolstadt und streamen in Full HD“ 🎶', '„Herzlich willkommen aus der Pinguin-Hauptstadt Ingolstadt“', '[drin] Heute ist der Rutenbrunnen dran']) ok(falschDa(l, 'Ingolstadt'), `Gegenprobe: „${l}“ fällt nicht auf`);
  for (const l of ['[drin] Krakau! Hier spielt der Trompeter', 'Adam: „Ich bin zum ersten Mal hier“', 'Ab Ellwangen ging\'s 2021 Richtung Süden!', 'Hierarchie, Papier und Klavier', '„Wir sind in Ingolstadt und streamen in Full HD“ – 2018 zur Hymne erklärt 🎶']) ok(!falschDa(l, 'Ingolstadt'), `Gegenprobe: „${l}“ fällt zu Unrecht auf`);
  // Und dasselbe Zitat steht zu einem Ort nur in einer Zeile, auch wenn die eine zum Weihnachtsmarkt oder zum Bauwerk gehört:
  // Sonst schreibt der Chat es bei einem Besuch zweimal. Nur auf dem Weg dorthin darf er es vorwegnehmen („Endlich die
  // Uniklinik, …“). (Code-Audit 11 R80-A13, 30.12.2026: In Rüdesheim stand „Aber ich bin nicht so groß“ in beiden Listen)
  const glatt = (l) => l.toLowerCase().replace(/[^a-zäöüß ]/g, '').replace(/ +/g, ' ');
  const zitate = (l) => [...l.matchAll(/„([^“]+)“/g)].map((m) => glatt(m[1]).trim()).filter((z) => z.split(' ').length > 3);
  const doppelt = (a, b) => zitate(a).some((z) => zitate(b).some((y) => y.includes(z) || z.includes(y)));
  for (const key of keys) {
    const da = [ORT_CHAT, MARKT_CHAT, BAUWERK_CHAT].flatMap((topf) => topf[key] ?? []).filter((l) => !tags(l).includes('unterwegs'));
    da.forEach((a, i) => da.slice(i + 1).forEach((b) => ok(!doppelt(a, b), `${key}: Dasselbe Zitat steht zweimal: ${a} · ${b}`)));
  }
  ok(doppelt('Adam: „Aber ich bin nicht so groß“ 🚂', '„Nur für Kinder … aber ich bin nicht so groß“') && !doppelt('„Ich bin hier“', '„Ich bin hier, und du?“'), 'Gegenprobe: dasselbe Zitat');
  console.log(`  Vorrat: ${summe} Zeilen (CHAT ${chatZeilen.length}, davon ${mehr.length} neu aus data-chat.js · ${ortZeilen.length} Zeilen zu ${Object.keys(ORT_CHAT).length} Orten · ${landZeilen.length} zu ${Object.keys(LAND_CHAT).length} Ländern)`);
}

// --- im Stream: am rechten Ort, jede einmal, mit Pausen ----------------------------------------------------------------
const marktZeilen = [...Object.entries(MARKT_CHAT).flatMap(([key, ls]) => ls.map((l) => ({ art: 'markt', key, l }))), ...MARKT_CHAT_ALLE.map((l) => ({ art: 'markt', key: '', l }))];
const bauwerkZeilen = Object.entries(BAUWERK_CHAT).flatMap(([key, ls]) => ls.map((l) => ({ art: 'bauwerk', key, l })));
const wer = new Map([...ortZeilen, ...landZeilen, ...marktZeilen, ...bauwerkZeilen].map((z) => [untag(z.l), z]));
const keyOf = (i) => (i >= 0 && places[i] ? places[i].key : '');
function lauf(seed, mins, ort = -1, ausland = false, vorher = null) {
  const sim = makeStream({ driver: DRIVERS.mittel, seed, endless: true, ...(ort >= 0 ? { start: places[ort].node, place: ort } : {}) });
  const g = sim.game;
  vorher?.(g);
  // ausland: Der Chat bietet nur auf Ziele außerhalb Deutschlands, solange es eins zur Wahl gibt (die Wahl selbst, der
  // Takt und die Fahrt bleiben die des Spiels)
  if (ausland) {
    const alle = g.bidTargets.bind(g);
    g.bidTargets = () => {
      const l = alle();
      const a = l.filter((t) => places[t.place].cc !== 'DE');
      return a.length ? a : l;
    };
  }
  const echt = g.ortChat;
  const rec = [];
  g.ortChat = function () {
    const platz = this.platzGesagt;
    const line = echt.call(this);
    if (line) {
      const sec = sim.trip.section;
      const ziel = this.navi.target && places[this.navi.target.place] ? this.navi.target.place : -1;
      rec.push({ t: this.t, line, here: sec.kind === 'stadt' ? keyOf(sec.place) : '', ziel: keyOf(ziel), land: sim.trip.country, zielLand: ziel >= 0 ? places[ziel].cc : '', amPlatz: this.platzGesagt !== platz });
    }
    return line;
  };
  sim.step(mins * 60);
  return { sim, rec };
}
let gezeigt = 0;
let drinN = 0;
const orteGesehen = new Set();
// Die Streams ab Erlensee bleiben in Deutschland, mit deutschen Zielen: Die Zeilen der Länder liefen nie, und keine
// Prüfung merkte, wenn sie ganz fehlten (Code-Audit 9, Befund WT12, 16.12.2026). Weitere Streams beginnen deshalb in
// Bocholt an der Grenze, und der Chat bietet dort nur auf Ziele im Ausland: Das Navi-Ziel liegt gleich in den
// Niederlanden (Zeilen auf dem Weg dorthin), nach gut zwei Minuten fährt der Wagen dort (Zeilen im Land). Gezählt
// werden nur die Zeilen dieser Streams. Bis Code-Audit 11 R21-T2 (19.12.2026) war es ein Stream mit einem
// ausgesuchten Keim und freier Zielwahl: Keim 3 fuhr gar nicht mehr hinüber (von zwölf Keimen sechs), und die
// Untergrenze war nur grün, solange die Streams ab Erlensee zufällig Länderzeilen brachten. Mit Zielen im Ausland
// fahren alle hinüber; eine Zeile auf dem Weg kommt in den gut zwei Minuten bis zur Grenze nur mit 9 von 12 Keimen
// (vorher hat der Chat das Ziel selbst dran, danach Pause) – darum weitere Keime, bis beides kam. (Seit dem 22.12.2026
// höchstens zwanzig statt sechs: In 13 Läufen brauchte es dafür 26 Keime, einmal fünf in einem Lauf. Mit höchstens
// sechs hätte der Prüfstand rechnerisch in jeder 22. Nacht vergeblich gesucht.)
const bocholt = places.findIndex((p) => p.key === 'Bocholt');
const land = { hier: 0, weg: 0, zeilen: 0, keime: [] };
function pruefe(seed, mins, ort, ausland) {
  const { sim, rec } = lauf(seed, mins, ort, ausland);
  const chat = sim.log.chat;
  if (ort < 0) gezeigt += rec.length;
  else land.zeilen += rec.length;
  for (const r of rec) {
    const z = wer.get(r.line);
    ok(!!z, `nicht aus dem Ortsgedächtnis: ${r.line}`);
    if (!z) continue;
    const tg = tags(z.l);
    if (ort < 0) orteGesehen.add(z.key);
    if (z.art === 'ort') {
      if (tg.includes('drin')) ok(r.here === z.key, `[drin] ${z.key} außerhalb (in ${r.here || '–'}): ${r.line}`);
      else if (tg.includes('unterwegs')) ok(r.ziel === z.key && r.here !== z.key, `[unterwegs] ${z.key} nicht auf dem Weg: ${r.line}`);
      else ok(r.here === z.key || r.ziel === z.key, `${z.key} weder hier noch Ziel (hier ${r.here || '–'}, Ziel ${r.ziel}): ${r.line}`);
      if (r.here === z.key && ort < 0) drinN++;
    } else if (z.art === 'bauwerk') ok(r.here === z.key, `Bauwerk ${z.key} (in ${r.here || '–'}): ${r.line}`);
    else if (z.art === 'markt') ok(z.key ? r.here === z.key : r.here in MARKT_ORTE, `Weihnachtsmarkt ${z.key} (in ${r.here || '–'}): ${r.line}`);
    else {
      if (tg.includes('drin')) ok(r.land === z.key, `[drin] Land ${z.key} außerhalb (in ${r.land || 'DE'}): ${r.line}`);
      else ok(r.land === z.key || r.zielLand === z.key, `Land ${z.key} weder hier noch Ziel: ${r.line}`);
      if (ort >= 0 && r.land === z.key) land.hier++;
      else if (ort >= 0) land.weg++;
    }
    ok(chat.filter((m) => m.text === r.line).length === 1, `nicht genau einmal im Chat: ${r.line}`);
  }
  // (nur die erste Zeile an einem Weihnachtsmarkt oder Bauwerk wartet auf keine Pause)
  for (let i = 1; i < rec.length; i++) ok(rec[i].amPlatz || rec[i].t - rec[i - 1].t >= ORTSGEDAECHTNIS.drin[0] - 0.1, `zwei Ortszeilen ${(rec[i].t - rec[i - 1].t).toFixed(1)} s nacheinander`);
  // Mini Adam schreibt nicht in den Chat (Besitzer, 08.12.2026)
  ok(!chat.some((m) => m.name === 'Mini Adam' || m.badge === 'STREAMER'), 'Mini Adam schreibt in den Chat');
  if (seed === 3 && ort < 0) for (const r of rec.slice(0, 4)) console.log(`  ${Math.round(r.t)} s ${r.here ? 'in ' + r.here + ', ' : ''}Ziel ${r.ziel || '–'} → ${wer.get(r.line)?.key}: „${r.line}“`);
}
pruefe(3, 45, -1, false);
pruefe(8, 45, -1, false);
for (let seed = 1; seed <= 20 && !(land.hier >= 1 && land.weg >= 1); seed++) {
  pruefe(seed, 15, bocholt, true);
  land.keime.push(seed);
}
ok(gezeigt >= 8, `in zwei Streams nur ${gezeigt} Zeilen aus dem Ortsgedächtnis`);
ok(drinN >= 2, `nur ${drinN} Zeilen in einem Ort selbst`);
ok(land.hier >= 1 && land.weg >= 1, `Zeilen der Länder ab Bocholt: ${land.hier} im Land, ${land.weg} auf dem Weg dorthin`);

// --- am Fundstück: Seine Geschichte erzählt der Chat nur einmal ------------------------------------------------------
// (Code-Audit 11 R80-A12, 30.12.2026: Im Vorbeifahren schreibt der Chat den Satz zum Fundstück, andenken-test. „Ich sehe aus wie
// so eine Schildkröte“ stand in Volente danach noch einmal darunter, als Zeile über den Ort)
{
  const g = makeStream({ driver: DRIVERS.mittel, seed: 3, endless: true }).game;
  const besuch = (key, nr, stueck, start = false) => {
    const place = places.findIndex((p) => p.key === key);
    const section = { kind: 'stadt', place, s0: 0, s1: 1200, spotS: 700, start };
    g.navi.target = null;
    g.streamNr = nr;
    g.world.trip = () => ({ section, s: 100, country: places[place].cc });
    g.world.town = () => ({ plan: { place: places[place], andenken: stueck } });
    g.ortReset();
    const geteilt = (l, satz) => [...kern(untag(l), key)].filter((w) => kern(satz, key).has(w)).length;
    const gesagt = [];
    // (was nach dem Gesagten nichts Neues mehr bringt, wartet auf einen anderen Stream: Abschnitt darunter)
    const wartet = (x) => g.erzaehlt.schon(untag(x), g.chatNr) || gesagt.some(({ l }) => nichtsNeues(kern(untag(x), key), kern(l, key)));
    const offen = () => {
      g.ortCtx = { drin: true, key };
      const l = ORT_CHAT[key].filter((x) => !g.ortUsed.has(x) && g.fits(x));
      g.ortCtx = null;
      return l;
    };
    for (let i = 0; i < 400 && offen().some((x) => !wartet(x)); i++) {
      g.t += ORTSGEDAECHTNIS.drin[1] + 1;
      const vorher = offen().filter((x) => !wartet(x));
      const l = g.ortChat();
      if (l && ORT_CHAT[key].some((x) => untag(x) === l)) gesagt.push({ l, vorher });
      if (l) g.chat(l);
    }
    return { gesagt, geteilt, warten: offen().length };
  };
  let [weg, zuletzt] = [0, 0];
  g.ds.erzaehlt = () => false; // (was die Durchsagen erzählt haben, prüft durchsagen-test)
  for (const key of Object.keys(ANDENKEN).filter((k) => ORT_CHAT[k])) for (const nr of [0, 1]) {
    const { name, satz } = andenkenAm(key, nr);
    if (nr && name === andenkenAm(key, 0).name) continue;
    const { gesagt, geteilt } = besuch(key, nr, name);
    ok(gesagt.length > 0, `${key}: Neben dem Fundstück ${name} fällt dem Chat zum Ort nichts mehr ein`);
    for (const { l, vorher } of gesagt) {
      const n = geteilt(l, satz);
      ok(n < 2, `${key}: Der Chat erzählt die Geschichte des Fundstücks noch einmal: „${satz}“ · „${l}“`);
      if (n) zuletzt++;
      ok(!n || vorher.every((x) => geteilt(x, satz)), `${key}: „${l}“ hat mit dem Fundstück zu tun und kommt vor dem, was der Chat sonst über den Ort weiß`);
    }
    weg += ORT_CHAT[key].filter((l) => geteilt(l, satz) > 1).length;
  }
  ok(weg > 50 && zuletzt > 50, `Fundstücke: nur ${weg} Zeilen mit derselben Geschichte, ${zuletzt} mit einem gemeinsamen Wort – prüft der Abschnitt noch?`);
  // Steht es nicht da, oder fährt er im Startort los, kommt jede Zeile
  const { name, satz } = andenkenAm('Volente (Texas)', 0);
  for (const [stueck, start] of [[undefined, false], [name, true]]) {
    const { gesagt, geteilt } = besuch('Volente (Texas)', 0, stueck, start);
    ok(gesagt.some(({ l }) => geteilt(l, satz) > 1), `Volente ${start ? 'als Startort' : 'ohne Fundstück'}: Die Zeile mit der Schildkröte fehlt`);
  }
  console.log(`  Fundstücke: ${weg} Zeilen erzählen dieselbe Geschichte und bleiben dort weg, ${zuletzt} mit einem gemeinsamen Wort kommen zuletzt`);

  // --- zwei Zeilen über dasselbe: In einem Stream kommt nur eine, oder erst die knappe und dann die mit dem Witz ---------
  // (Code-Audit 11 R81-A29, 31.12.2026: „Prag 2021: Spielemuseum mitten im Einkaufszentrum“ und zehn Sekunden später „Prag
  // 2021: Spielemuseum im Einkaufszentrum“. In 67 Orten sagte eine Zeile nach einer anderen nichts Neues)
  let gehalten = 0;
  const stumm = [];
  for (const key of Object.keys(ORT_CHAT)) {
    const { gesagt, warten } = besuch(key, 0, undefined);
    const worum = gesagt.map(({ l }) => kern(l, key));
    if (!gesagt.length) stumm.push(key);
    worum.forEach((w, i) => worum.slice(0, i).forEach((v, j) => ok(!nichtsNeues(w, v), `${key}: „${gesagt[i].l}“ sagt nach „${gesagt[j].l}“ nichts Neues`)));
    if (warten) gehalten++;
  }
  ok(!stumm.length, `zu diesen Orten fällt dem Chat nichts mehr ein: ${stumm.join(', ')}`);
  ok(gehalten > 20, `nur in ${gehalten} Orten blieb eine Zeile weg, die dasselbe erzählt, prüft der Abschnitt noch?`);
  // Keine fällt ganz weg: In einem anderen Stream ist die andere dran
  const prag = ORT_CHAT.Prag.filter((l) => l.includes('Einkaufszentrum')).map(untag);
  const kam = new Set(Array.from({ length: 30 }, () => besuch('Prag', 0, undefined).gesagt.map(({ l }) => l).filter((l) => prag.includes(l))).flat());
  ok(prag.length === 2 && kam.size === 2, `Prag: In 30 Besuchen kamen nur ${kam.size} von ${prag.length} Zeilen zum Spielemuseum`);
  console.log(`  Zwei Zeilen über dasselbe: in ${gehalten} Orten wartet eine auf einen anderen Stream`);
}

// --- der Zufall des Chats: ohne Ortsgedächtnis verläuft der Stream sonst genauso -------------------------------------
// (Am 22.12.2026 entschied ein Würfel des Chats auch darüber, ob jemand etwas zu einem Betrag sagt, nebenbei in game.js.
// Drei Keime, weil bei einem allein die Zahl der Zeilen auch zufällig stimmen kann. Wen das Sprachstudio als neu begrüßt,
// hängt aber davon ab, wer schon geschrieben hat – R70-A4, stream.js neuerName –, und ein anderer Name dauert auch anders
// lang: Hier behält jeder den gewürfelten.
// Wie lange sich der Gruß an einen Neuen Zeit lässt, würfelt der Chat, 3,5 bis 7 Sekunden – studio.js GRUSS_ZURUECK. Kam
// der Neue kurz vor Schluss, stand sein Gruß im einen Stream schon da und stand im anderen noch aus: 1544 statt 1543
// Zeilen in der Rüttel-Probe mit 3 (23.12.2026). Die Grüße zählen deshalb für sich, und nur der letzte darf fehlen.
// Aus demselben Grund gilt hier jeder Käufer einer Durchsage als neu: „Ich bin gerade erst reingekommen“ sagt nur, von wem
// noch nichts kam (FACTS neuling). Hatte der gewürfelte Käufer nur im einen Stream schon geschrieben, sprang dort eine andere
// Durchsage ein – Keim 5 in der Rüttel-Probe mit 2, 27.12.2026)
const gewuerfelt = (g) => {
  g.neuerName = (name = viewerName()) => name;
  g.bekannte = () => [];
  g.gruesse = 0;
  const echt = g.chatLine;
  g.chatLine = function (topf, ...rest) {
    if (topf === CHAT.willkommen) this.gruesse++;
    return echt.call(this, topf, ...rest);
  };
};
for (const keim of [5, 6, 7]) {
  const spur = (sim) => JSON.stringify([sim.log.speak.map((s) => [s.t.toFixed(2), s.who, s.text]), sim.log.tv.map((x) => [x.t.toFixed(2), x.name]), sim.game.money]);
  const a = lauf(keim, 20, -1, false, gewuerfelt);
  const sb = makeStream({ driver: DRIVERS.mittel, seed: keim, endless: true });
  sb.game.ortChat = () => '';
  gewuerfelt(sb.game);
  sb.step(20 * 60);
  ok(a.rec.length > 0, `Keim ${keim}: im Vergleichslauf kam keine Ortszeile`);
  ok(spur(a.sim) === spur(sb), `Keim ${keim}: das Ortsgedächtnis verschiebt den übrigen Stream (Ziele, Durchsagen, Folgen, Geld)`);
  const [gm, go] = [a.sim, sb].map((x) => x.game.gruesse);
  const [mit, ohne] = [a.sim.log.chat.length - gm, sb.log.chat.length - go];
  ok(mit === ohne, `Keim ${keim}: mit Ortsgedächtnis schreibt der Chat mehr oder weniger Zeilen (${mit} statt ${ohne})`);
  ok(go >= 3 && Math.abs(gm - go) <= 1, `Keim ${keim}: mit Ortsgedächtnis begrüßt der Chat ${gm} Neue statt ${go}`);
}

console.log(`  Ortsgedächtnis: ${gezeigt} Zeilen in zwei Streams à 45 min (${drinN} im Ort selbst; ${orteGesehen.size} Orte und Länder), jede zur rechten Zeit und einmal · ab Bocholt (Keim ${land.keime.join(', ')}, je 15 min, Ziele im Ausland) ${land.zeilen} Zeilen, aus dem Land ${land.hier}× dort und ${land.weg}× auf dem Weg dorthin`);
console.log(`ortschat-test: ${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);
