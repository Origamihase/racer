// BrunnenTV-Spezialfolgen, Sprachversionen und der 1. FC Brunnen-Fanclub (src/game/spezialfolgen.js,
// src/game/parts/spezial.js): An jedem Ort der Karte passt ein Gruß jeder besonderen Folge vor den Ruf, OMIs Sätze
// bleiben kurz, kein Platzhalter bleibt stehen. Die Wahl stimmt (Jubiläum = Wasserspiel, Braunschweig = Oker,
// Stickstoff nur an Brunnen ohne Wasser, Sprachversion nach Land, Flensburg dänisch, Bilbao Fanclub, nichts im
// Staffelfinale). Im simulierten Stream ruft Mini Adam in jeder besonderen Folge „Schöner Brunnen!“ (der Besitzer,
// 27.11.2026: „sonst ist es kein BrunnenTV“), die Bauchbinde nennt die Folge, und der Fanclub wächst im Spielstand.
import { RUF_FRUEH } from '../src/game/eroeffnung.js';
import { places } from '../src/map/graph.js';
import { TV } from '../src/world/xxl/brunnentv.js';
import { VOICES, SCHOENER_BRUNNEN } from '../src/data.js';
import { estimateSpeech } from '../src/speech.js';
import { mulberry32 } from '../src/util.js';
import {
  SPEZIALE, SPRACHEN, FANCLUB, WASSERSPIEL, FLUSS, STICKSTOFF, VALLETTA, OMI_MAX, besonderesFor, spracheFor, flussAm, mitArtikel, fuelleSpezial, isJubilaeum, cleanFanclub, beitreten, flagge,
} from '../src/game/spezialfolgen.js';
import { SpezialPart } from '../src/game/parts/spezial.js';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { storeSave, loadSave } from '../src/save.js';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    if (fails <= 25) console.error('FEHLER: ' + msg);
  }
};
const byKey = (k) => places.find((p) => p.key === k);

// --- Texte an jedem Ort --------------------------------------------------------------------------------------------
const room = (TV.gruss - TV.line - 0.3) / 1.35;
const fits = (l) => estimateSpeech(l, VOICES.adam.rate) <= room;
const ruf = SCHOENER_BRUNNEN.say;
let flussOrte = 0;
for (const p of places) {
  const fluss = flussAm(p) || 'Oker';
  if (flussAm(p)) flussOrte++;
  const w = { ort: p.name, n: '1.000', fluss, m: '12.345' };
  const lists = [
    ['Wasserspiel', WASSERSPIEL.gruss, WASSERSPIEL.omi],
    ...(FLUSS.laender.includes(p.cc) ? [['Fluss', FLUSS.gruss, FLUSS.omi.slice(-1)]] : []),
    ['Stickstoff', STICKSTOFF.gruss, STICKSTOFF.omi],
    ...(VALLETTA.orte.includes(p.key) ? [['Valletta', VALLETTA.gruss, VALLETTA.omi]] : []),
    ['Fanclub', FANCLUB.aufruf, [...FANCLUB.omi, ...FANCLUB.omiGruendung]],
    ...SPRACHEN.map((s) => [s.key, s.gruss, s.omi]),
  ];
  for (const [k, gruss, omi] of lists) {
    const g = gruss.map((l) => fuelleSpezial(l, w));
    ok(g.some(fits), `${p.name}: kein Gruß „${k}“ passt vor den Ruf (${g.join(' | ')})`);
    for (const l of [...g, ...omi.map((x) => fuelleSpezial(x, w))]) {
      ok(!/[{}]/.test(l), `${p.name}: Platzhalter übrig: ${l}`);
      ok(!l.includes(ruf), `${k}: der Ruf steht in einer eigenen Zeile – er gehört allein dem Ruf: ${l}`);
    }
    for (const l of omi.map((x) => fuelleSpezial(x, w))) ok(l.length <= OMI_MAX, `${p.name}: OMI zu lang (${l.length}): ${l}`);
  }
}
for (const s of [...SPEZIALE, ...SPRACHEN]) ok(s.chat.length >= 3 && s.chat.every((l) => l.length <= 52), `${s.key}: zu wenige oder zu lange Chatzeilen`);
for (const k of ['beitritt', 'chor', 'beitrittNebenbei']) ok(FANCLUB[k].length >= 2 && FANCLUB[k].every((l) => l.length <= 52), `Fanclub ${k}: zu wenige oder zu lange Zeilen`);
ok(flussOrte > 60, `nur ${flussOrte} Orte mit Fluss`);
console.log(`  Texte: an allen ${places.length} Orten passen Grüße vor den Ruf, OMI ≤ ${OMI_MAX} Zeichen; ${flussOrte} Orte mit Fluss in der Nähe`);

// --- Artikel und Flüsse ---------------------------------------------------------------------------------------------
ok(mitArtikel('Oker') === 'die Oker' && mitArtikel('Main') === 'der Main' && mitArtikel('Roter Main') === 'der Rote Main' && mitArtikel('Rhein') === 'der Rhein' && mitArtikel('Speyerbach') === 'der Speyerbach', 'Artikel der Flüsse');
ok(flussAm(byKey('Braunschweig')) === 'Oker', `Braunschweig: ${flussAm(byKey('Braunschweig'))}`);
ok(fuelleSpezial(FLUSS.gruss[0], { fluss: 'Oker' }) === 'Der größte Brunnen hier: die Oker!', 'Gruß Fluss-Spezial');
ok(fuelleSpezial(FLUSS.name, { fluss: 'Main' }) === 'BrunnenTV Spezial: Der Main', 'Bauchbinde Fluss-Spezial');
ok(flagge('US') === '🇺🇸' && flagge('') === '', 'Flagge');

// --- Was eine Folge besonders macht -------------------------------------------------------------------------------
{
  const R = () => 0.99;
  const za = () => 0;
  ok(isJubilaeum(10) && isJubilaeum(25) && isJubilaeum(150) && !isJubilaeum(11) && !isJubilaeum(120), 'Jubiläen');
  const hof = byKey('Fulda');
  ok(besonderesFor(10, hof, R).spezial === WASSERSPIEL, 'Folge 10 ohne Wasserspiel');
  const ri = { key: 'interview' };
  ok(besonderesFor(25, hof, R, { rubrik: ri }).rubrik === null, 'Jubiläum lässt die Rubrik stehen');
  // (eine Sprachversion grüßt mit eigenem Satz, wo die Rubrik ihre Frage hätte: keine Rubrik, auch keine halbe)
  for (const k of ['Los Angeles', 'Flensburg', 'Dinxperlo', 'Luxemburg']) ok(besonderesFor(5, byKey(k), R, { rubrik: ri }).rubrik === null, `Sprachversion in ${k} behält die Rubrik`);
  ok(besonderesFor(5, hof, R, { rubrik: ri }).rubrik === ri, 'Rubrik ohne Sprachversion verloren');
  const aus = besonderesFor(10, hof, R, { zustand: 'aus' });
  ok(aus.spezial !== WASSERSPIEL && aus.jubelOffen, 'Wasserspiel an einem Brunnen ohne Wasser');
  ok(besonderesFor(11, hof, R, { jubel: true }).spezial === WASSERSPIEL, 'verschobenes Jubiläum kommt nicht');
  ok(besonderesFor(7, hof, za, { zustand: 'leer' }).spezial === STICKSTOFF, 'Stickstoff an leerem Brunnen fehlt');
  // (an einem Brunnen, der nur aus ist, steht Wasser im Becken: „Ein Brunnen ohne Wasser“ wäre falsch)
  let sa = 0;
  for (let i = 0; i < 2000; i++) if (besonderesFor(7, hof, mulberry32(i), { zustand: 'aus' }).spezial === STICKSTOFF) sa++;
  ok(sa === 0, 'Stickstoff „ohne Wasser“ an einem Brunnen, der nur aus ist und Wasser im Becken hat');
  let st = 0;
  for (let i = 0; i < 2000; i++) if (besonderesFor(7, hof, mulberry32(i)).spezial === STICKSTOFF) st++;
  ok(st === 0, 'Stickstoff an einem laufenden Brunnen');
  const bs = besonderesFor(4, byKey('Braunschweig'), R);
  ok(bs.spezial === FLUSS && bs.fluss === 'Oker', 'Braunschweig ohne Oker-Spezial');
  ok(besonderesFor(10, byKey('Nürnberg'), R, { finale: true }).spezial === null && besonderesFor(10, byKey('Nürnberg'), R, { finale: true }).jubelOffen, 'Spezial im Staffelfinale');
  ok(spracheFor(byKey('Los Angeles')).logo === 'FountainTV' && spracheFor(byKey('London')).key === 'fountain', 'FountainTV fehlt');
  ok(spracheFor(byKey('Flensburg')).key === 'danske' && spracheFor(byKey('Kopenhagen')).key === 'danske', 'Danske version fehlt');
  ok(spracheFor(byKey('Luxemburg')).key === 'luxemburg' && spracheFor(byKey('Dinxperlo')).key === 'niederlande', 'Luxemburg/Niederlande');
  ok(spracheFor(byKey('Paris')) === null && spracheFor(hof) === null, 'Sprachversion, wo keine hingehört');
  ok(besonderesFor(5, byKey('Bilbao'), R).fanclub === FANCLUB, 'Bilbao ohne Fanclub');
  // das Comeback in Valletta (Malta 2018): nur die erste Folge dort, nur wenn der Brunnen an ist; ein Jubiläum wartet
  const val = byKey('Valletta');
  ok(!!val && besonderesFor(7, val, R, { erste: true }).spezial === VALLETTA, 'Valletta: erste Folge ohne Comeback');
  ok(besonderesFor(7, val, za, { erste: false }).spezial !== VALLETTA, 'Valletta: Comeback in jeder Folge');
  ok(besonderesFor(7, val, R, { erste: true, zustand: 'aus' }).spezial !== VALLETTA, 'Valletta: Comeback an einem Brunnen, der aus ist');
  ok(besonderesFor(7, hof, R, { erste: true }).spezial !== VALLETTA, 'Comeback außerhalb von Valletta');
  const vj = besonderesFor(10, val, R, { erste: true });
  ok(vj.spezial === VALLETTA && vj.jubelOffen, 'Valletta: Jubiläum verdrängt das Comeback oder geht verloren');
  ok(besonderesFor(7, val, R, { erste: true, finale: true }).spezial === null, 'Valletta im Finale');
  ok(VALLETTA.erklaerung.includes('creepy Stimme') && VALLETTA.chat.some((l) => l.startsWith('BrunnenTV, Chance für ein Comeback')), 'Valletta: Erklärung oder Chat aus dem Stream fehlt');
  ok(besonderesFor(2, hof, za).fanclub === null, 'Fanclub vor Folge 3');
  ok(besonderesFor(5, hof, za, { rubrik: ri }).fanclub === null, 'Fanclub neben einer Rubrik');
  // Anteile über viele Folgen (deutsche Orte mit Fluss)
  const R2 = mulberry32(5);
  const n = { fluss: 0, fanclub: 0 };
  let last = null;
  let twice = 0;
  const orte = places.filter((p) => p.cc === 'DE' && flussAm(p) && p.key !== 'Braunschweig');
  for (let i = 0; i < 4000; i++) {
    const nr = 200 + i * 3 + 1;
    const b = besonderesFor(isJubilaeum(nr) ? nr + 1 : nr, orte[i % orte.length], R2, { last, gegruendet: true });
    if (b.spezial === FLUSS) n.fluss++;
    if (b.fanclub) n.fanclub++;
    if (last && ((b.spezial && last.spezial === b.spezial) || (b.fanclub && last.fanclub))) twice++;
    last = b;
  }
  ok(twice === 0, `${twice}× dieselbe besondere Folge hintereinander`);
  ok(n.fluss > 250 && n.fluss < 700 && n.fanclub > 200 && n.fanclub < 600, `Anteile: ${JSON.stringify(n)} von 4000`);
  console.log(`  Anteil an Orten mit Fluss: Fluss-Spezial ${(n.fluss / 40).toFixed(0)} %, Fanclub-Folge ${(n.fanclub / 40).toFixed(0)} %`);
}

// --- Fanclub im Spielstand -----------------------------------------------------------------------------------------
{
  const fc = cleanFanclub(null);
  ok(fc.m === 0 && fc.seit === 0 && fc.namen.length === 0, 'leerer Fanclub');
  ok(beitreten(fc, ['A', 'B', 'A'], 7).length === 2 && fc.m === 2 && fc.seit === 7, 'Beitritt');
  ok(beitreten(fc, ['A'], 8).length === 0 && fc.m === 2 && fc.seit === 7, 'doppelter Beitritt');
  ok(cleanFanclub({ m: -3, seit: 4, namen: [1, 'x'] }).m === 0, 'kaputter Fanclub');
  ok(cleanFanclub({ m: 5, seit: 4, namen: ['x', 7] }).namen.length === 1, 'Namen aufgeräumt');
}

// --- Der Chor nach dem Ruf: Jedes gemerkte Mitglied ruft gleich oft mit --------------------------------------------
// (Audit 9, Befund JM1, 16.12.2026: Die Wahl sortierte mit Zufall als Vergleich, sort(() => R() - 0.5) – in V8 stand
// das älteste Mitglied in 13,6 % der Fanclub-Folgen im Chor statt in 5 %. Die Art fängt die Regel in eslint.config.js)
{
  const namen = Array.from({ length: FANCLUB.namen }, (_, i) => `Fan ${i + 1}`);
  for (const fanclub of [true, false]) {
    const n = new Map(namen.map((x) => [x, 0]));
    let rufe = 0;
    const g = { save: { fanclub: { m: 999, seit: 1, namen } }, later: (t, f) => f(), chat: (text, name) => (n.set(name, n.get(name) + 1), rufe++) };
    for (let i = 1; i <= 10000; i++) SpezialPart.prototype.spezialNachRuf.call(g, { spR: mulberry32(Math.imul(i, 2654435761) >>> 0), fanclub });
    const ideal = rufe / namen.length;
    const lo = Math.min(...n.values());
    const hi = Math.max(...n.values());
    ok(lo >= ideal * 0.7 && hi <= ideal * 1.3, `Fanclub-Chor ${fanclub ? 'in der Fanclub-Folge' : 'sonst'}: ein Mitglied ${(hi / ideal).toFixed(2)}×, eines ${(lo / ideal).toFixed(2)}× so oft wie gerecht, das älteste ${(n.get(namen[0]) / ideal).toFixed(2)}×`);
  }
}

// --- Im simulierten Stream -----------------------------------------------------------------------------------------
function episodes(sim, n, secs = 2400) {
  const out = [];
  let tv = null;
  for (let t = 0; t < secs && out.length < n; t += 0.5) {
    sim.step(0.5);
    const g = sim.game.tv;
    if (g && !tv) tv = { t0: g.t0, t1: Infinity, n: g.n, finale: !!g.finale, spezial: g.spezial, sprache: g.sprache, fanclub: g.fanclub, eroeffnung: g.eroeffnung };
    if (!g && tv) {
      tv.t1 = sim.game.t;
      // (das Staffelfinale hat sein eigenes Format und seinen Ruf erst nach der Erzählung – schoennbrun-test prüft es;
      // es kam hier nur, wenn der Zufall nach Nürnberg führte, wie seit PR 277 mit Keim 3)
      if (!tv.finale) out.push(tv);
      tv = null;
    }
  }
  return out;
}
for (const [seed, force, album] of [[3, { spezial: 'wasserspiel' }, 0], [5, { spezial: 'stickstoff' }, 0], [7, { fanclub: true }, 0], [9, null, 9], [11, { spezial: 'valletta' }, 0]]) {
  const sim = makeStream({ driver: DRIVERS.zuegig, seed, endless: true, album: album ? Array.from({ length: album }, (_, i) => ({ n: i + 1, p: 'Fulda', k: 'x', t: 0, u: 0 })) : null });
  const { game, log } = sim;
  game.forceSpezial = force;
  const eps = episodes(sim, 2);
  ok(eps.length >= 2, `Seed ${seed}: nur ${eps.length} Folgen`);
  for (const e of eps) {
    const inside = (t) => t >= e.t0 && t <= e.t1 + 0.01;
    const at = (x) => x.t - e.t0;
    const call = log.say.filter((x) => inside(x.t) && x.text === ruf);
    ok(call.length === 1 && Math.abs(at(call[0]) - TV.call) < 0.6, `Seed ${seed}, Folge ${e.n}: Ruf „Schöner Brunnen!“ ${call.length}×`);
    // der Ruf kommt am Schluss (Besitzer, 08.12.2026): Vorher sagt niemand in der Folge „Schöner Brunnen“
    const frueh = call.length ? log.say.filter((x) => inside(x.t) && x.t < call[0].t && RUF_FRUEH.test(x.text)) : [];
    ok(!frueh.length, `Seed ${seed}: „Schöner Brunnen“ vor dem Ruf: ${frueh.map((x) => x.text).join(' | ')}`);
    const row = log.tv.find((x) => x.n === e.n);
    if (e.spezial) {
      ok(row && row.rubrik.startsWith(e.spezial.icon), `Seed ${seed}, Folge ${e.n}: Bauchbinde ohne Spezial ${JSON.stringify(row)}`);
      const omi = log.speak.filter((x) => inside(x.t) && x.who === 'nomi').map((x) => x.text);
      ok(omi.some((l) => e.spezial.omi.some((o) => fuelleSpezial(o, { n: String(e.n), ort: '', fluss: e.fluss, m: '' }).slice(0, 12) === l.slice(0, 12) || l.includes('Brunnen'))), `Seed ${seed}: OMI ohne Spezial-Satz ${omi}`);
    }
    if (e.fanclub) ok(row && row.rubrik.includes(FANCLUB.name), `Seed ${seed}: Bauchbinde ohne Fanclub ${JSON.stringify(row)}`);
  }
  if (album === 9) ok(eps[0].n === 10 && eps[0].spezial === WASSERSPIEL && eps[0].eroeffnung === WASSERSPIEL.eroeffnung, `Folge 10 ohne Wasserspiel (${eps[0].n}, ${eps[0].spezial && eps[0].spezial.key})`);
  if (force && force.fanclub) {
    const fc = game.save.fanclub;
    ok(fc && fc.m >= FANCLUB.neu[0] * 2 && fc.seit === eps[0].n, `Fanclub im Spielstand: ${JSON.stringify(fc)}`);
    const chor = log.chat.filter((x) => x.badge === FANCLUB.badge && FANCLUB.chor.includes(x.text));
    ok(chor.length >= 2, `kein Fanclub-Chor nach dem Ruf (${chor.length})`);
    ok(log.chat.filter((x) => x.badge === FANCLUB.badge).every((x) => fc.namen.includes(x.name)), 'Abzeichen bei einem, der nicht im Fanclub ist');
    console.log(`  Fanclub: ${fc.m} Mitglieder nach zwei Fanclub-Folgen, ${chor.length} Chor-Zeilen mit Abzeichen`);
  }
}

// --- Ein ausgefallenes Jubiläum kommt in der nächsten Folge – auch nach dem Neuladen der Seite ----------------------
// (Audit 8, Befund S5, 16.12.2026: Es stand nur am Spiel; nach dem Neuladen gab es dieses Jubiläum nie. Jetzt steht
// es im Spielstand, save.jubelOffen, und Game.start setzt das übrige Gedächtnis der Folgen zurück)
{
  const folgen = (n) => Array.from({ length: n }, (_, i) => ({ n: i + 1, p: 'Fulda', k: 'x', t: 0, u: 0 }));
  // Folge 10 an einem Brunnen, der heute aus ist: kein Wasserspiel
  const a = makeStream({ driver: DRIVERS.zuegig, seed: 9, endless: true, album: folgen(9) });
  a.game.world.zustand = () => 'aus';
  const [zehn] = episodes(a, 1);
  ok(zehn && zehn.n === 10 && zehn.spezial !== WASSERSPIEL, `Jubiläum an einem Brunnen ohne Wasser: Folge ${zehn && zehn.n} mit ${zehn && zehn.spezial && zehn.spezial.key}`);
  ok(a.game.save.jubelOffen === true, `Das ausgefallene Jubiläum steht nicht im Spielstand (jubelOffen ${a.game.save.jubelOffen})`);
  // die Seite wird neu geladen: Der Spielstand geht durch den Speicher (save.js), das Spiel ist ein neues
  const box = new Map();
  const vorher = globalThis.localStorage;
  globalThis.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: (k) => box.delete(k) };
  storeSave(a.game.save);
  const geladen = loadSave();
  globalThis.localStorage = vorher;
  ok(geladen.jubelOffen === true, `Nach dem Neuladen ist das Jubiläum nicht mehr offen (jubelOffen ${geladen.jubelOffen})`);
  const b = makeStream({ driver: DRIVERS.zuegig, seed: 9, endless: true, album: folgen(10) });
  b.game.save.jubelOffen = geladen.jubelOffen;
  const [elf] = episodes(b, 1);
  ok(elf && elf.n === 11 && elf.spezial === WASSERSPIEL, `Nach dem Neuladen: Folge ${elf && elf.n} feiert das Jubiläum nicht nach (${elf && elf.spezial && elf.spezial.key})`);
  ok(b.game.save.jubelOffen === false, 'Das nachgefeierte Jubiläum bleibt offen');
  console.log(`  Jubiläum: Folge 10 am Brunnen ohne Wasser fällt aus, Folge 11 nach dem Neuladen ist ${elf && elf.spezial ? elf.spezial.key : '–'}`);
}

console.log(`spezialfolgen-test: ${checks - fails}/${checks} ok`);
if (fails) process.exit(1);
