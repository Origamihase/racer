// Das Glücksrad (Regeln und Lauf: src/game/gluecksrad.js, Ablauf: src/game/memes.js updateRad, Bild: src/ui/gluecksrad.js,
// Platz: src/ui/sicht.js radPlatz und src/ui/ui.js radPlatz). Geprüft wird, was der Eigentümer am 22.12.2026 festgelegt
// hat: „… zeigt eine Auswahl an Orten, für die jemals in der SkylineTV-LIVE-Geschichte gespendet wurde. Das gefällt mir.
// Mach das Rad aber bitte nicht in die Bildschirmmitte. Wenn du keinen Platz findest, blende den Chat aus, platziere dort
// das Rad und lass es drehen, bis ein zufälliger Ort gefunden wurde. Das Glücksrad soll selten kommen und nicht vor 10
// besuchten Brunnen (an unterschiedlichen Orten).“ – „Das Rad soll auf keinen Fall in die Bildschirmmitte.“
//
// Wie selten es in langen Streams kommt und was es neben Duellen, Zwischenstopps und dem Zuschlag tut, prüft
// tools/memeslive-test.mjs; im Browser misst tools/sicht-check.js die Einblendung.
// Aufruf: node tools/gluecksrad-test.mjs (Teil von „npm test“)
import { makeStream, DRIVERS, mulberry32 } from './stream-sim.mjs';
import { installHud } from './lib/fakedom.mjs';
import { vielfahrer, radFaellig } from './lib/gluecksrad.mjs';
import { RAD, RAD_ZEIT, RAD_STEHT, merkGebot, jeGeboten, radLauf, radWinkel, radFeld, radStifte, radZeiger, radBild } from '../src/game/gluecksrad.js';
import { TAKT, taktFenster } from '../src/game/navi.js';
import { AUKTION } from '../src/game/parts/ziel.js';
import { places } from '../src/map/graph.js';
import { GLUECKSRAD } from '../src/data-memes.js';
import { RAHMEN } from '../src/data.js';
import { DEFAULT_SAVE, parseSave, mergeSave, saveDelta, applyDelta } from '../src/save.js';
import { Speech } from '../src/speech.js';
import { freeView, infoWidth, infoBottom, touchTop, droneHud, isNarrow, overlap } from '../src/ui/sicht.js';

let checks = 0;
let fails = 0;
const ok = (b, text) => {
  checks++;
  if (b) return true;
  fails++;
  if (fails <= 40) console.log('  ✗ ' + text);
  return false;
};
const TAU = Math.PI * 2;
const ort = (name) => places.find((p) => p.name === name);

// --- Der Lauf: Schwung, Auslauf, Halt auf dem Feld des Siegers --------------------------------------------------------
{
  const rnd = mulberry32(22);
  const FPS = 60;
  let weitest = 0;
  let laeufe = 0;
  const umdrehungen = [Infinity, 0];
  for (let n = RAD.felder[0]; n <= RAD.felder[1]; n++) {
    const list = Array.from({ length: n }, (_, i) => ({ name: 'Ort ' + i }));
    for (let sieg = 0; sieg < n; sieg++) {
      for (let k = 0; k < 12; k++) {
        const r = radLauf(list, sieg, 100, rnd);
        const tag = `Lauf (${n} Felder, Sieger ${sieg})`;
        laeufe++;
        ok(r.win === list[sieg] && r.steht === 100 + RAD_STEHT, `${tag}: Sieger oder Ende falsch`);
        ok(radBild(r, 99.9) === null, `${tag}: ist schon vor der Spende zu sehen`);
        let vor = radWinkel(r, r.t0);
        let v0 = Infinity;
        let schwung = 0;
        let zurueck = false;
        let schneller = false;
        let sprung = 0;
        let da = -1;
        for (let i = 1; i <= Math.ceil((RAD_STEHT + RAD_ZEIT.zeigen + RAD_ZEIT.ab + 0.2) * FPS); i++) {
          const t = r.t0 + i / FPS;
          const s = i / FPS - RAD_ZEIT.auf;
          const w = radWinkel(r, t);
          const v = w - vor;
          if (s <= 0) ok(w === r.von, `${tag}: dreht, ehe es ganz da ist`);
          else if (s < RAD_ZEIT.hol) schwung = Math.max(schwung, r.von - w);
          else {
            // (das Bild, in dem es umkehrt, zählt noch zum Schwung)
            if (v < -1e-9 && s > RAD_ZEIT.hol + 1 / FPS) zurueck = true;
            // (nach dem Ruck wird es nur noch langsamer)
            if (s > RAD_ZEIT.hol + 0.4) {
              if (v > v0 + 1e-9) schneller = true;
              v0 = v;
            }
          }
          sprung = Math.max(sprung, Math.abs(v));
          vor = w;
          const b = radBild(r, t);
          if (i / FPS < RAD_ZEIT.auf) {
            ok(b && b.da > da, `${tag}: fährt nicht stetig herein`);
            da = b ? b.da : 0;
          }
          if (b && t >= r.steht) ok(b.steht && b.feld === sieg && b.tempo === 0 && Math.abs(w - r.bis) < 1e-9, `${tag}: steht nicht auf dem Sieger (Feld ${b.feld})`);
          else if (b) ok(!b.steht, `${tag}: gilt ${(r.steht - t).toFixed(2)} s zu früh als gefunden`);
          if (t > r.steht + RAD_ZEIT.zeigen + RAD_ZEIT.ab) ok(b === null, `${tag}: bleibt stehen`);
        }
        const feld = TAU / n;
        const runden = (r.bis - r.von) / TAU;
        umdrehungen[0] = Math.min(umdrehungen[0], runden);
        umdrehungen[1] = Math.max(umdrehungen[1], runden);
        const mitte = Math.abs((((-r.bis / feld - sieg) % n) + n + n / 2) % n - n / 2);
        weitest = Math.max(weitest, mitte);
        ok(mitte <= 0.35, `${tag}: hält ${mitte.toFixed(2)} Felder neben der Mitte – zu nah an der Grenze`);
        ok(schwung > 0.05 && schwung < feld / 2, `${tag}: holt ${schwung.toFixed(2)} rad Schwung`);
        ok(!zurueck, `${tag}: dreht nach dem Schwung rückwärts`);
        ok(!schneller, `${tag}: wird beim Auslaufen wieder schneller`);
        ok(sprung < 0.25, `${tag}: springt ${sprung.toFixed(2)} rad in einem Bild`);
      }
    }
    // der Zeiger: frei in der Mitte eines Felds, mitgenommen an jedem Stift, und jeder Stift zählt einmal
    for (let i = 0; i < n; i++) ok(radZeiger(n, (i * TAU) / n) === 0 && radFeld(n, (-i * TAU) / n) === i, `Zeiger (${n} Felder): Mitte von Feld ${i}`);
    ok(radZeiger(n, TAU / n / 2 - 1e-6) > 0.4 && radStifte(n, TAU) - radStifte(n, 0) === n, `Zeiger (${n} Felder): je Umdrehung ${radStifte(n, TAU) - radStifte(n, 0)} Stifte`);
  }
  ok(umdrehungen[0] >= 3.5 && umdrehungen[1] <= 4.6, `Lauf: ${umdrehungen.map((x) => x.toFixed(1)).join(' bis ')} Umdrehungen`);
  // abgebrochen: Es hält an, nennt keinen Sieger und blendet aus
  const r = radLauf([1, 2, 3, 4, 5].map((i) => ({ name: 'Ort ' + i })), 2, 0, rnd);
  r.ab = 3;
  const halt = radBild(r, 3);
  ok(halt && !halt.steht && radBild(r, 3.2).winkel === halt.winkel && radBild(r, 3.2).da < 1 && !radBild(r, 3.2).steht && radBild(r, 3.01 + RAD_ZEIT.ab) === null, 'Lauf: Ein abgebrochenes Rad hält nicht an oder bleibt stehen');
  console.log(`  Lauf: ${laeufe} Läufe, ${umdrehungen.map((x) => x.toFixed(1)).join(' bis ')} Umdrehungen in ${RAD_ZEIT.dreh} s, Halt höchstens ${weitest.toFixed(2)} Felder neben der Mitte`);
}

// --- Was auf dem Rad steht: nur Orte, auf die je geboten wurde und die gerade gehen ------------------------------------
{
  const S = makeStream({ driver: DRIVERS.mittel, seed: 6, endless: true, live: true });
  const g = S.game;
  const nv = g.navi;
  const m = g.memes;
  vielfahrer(g);
  // geboten wurde nur auf jeden zweiten Ort; die übrigen fehlen im Spielstand oder stehen mit 0 darin
  const je = new Set();
  g.save.geboten = {};
  places.forEach((p, i) => {
    if (i % 2 === 0) je.add(p.key);
    if (i % 4 !== 1) g.save.geboten[p.key] = i % 2 ? 0 : 1 + (i % 3);
  });
  ok(jeGeboten(g.save).size === je.size, `Auswahl: ${jeGeboten(g.save).size} statt ${je.size} je gebotene Orte`);
  // (was der Stream selbst an Geboten bringt, kommt dazu – hier am Navi mitgeschrieben, nicht am Spielstand)
  const overbid = nv.overbid;
  nv.overbid = (s, wer, mehr, t) => {
    const ziel = overbid.call(nv, s, wer, mehr, t);
    je.add(places[ziel.place].key);
    return ziel;
  };
  const n = { raeder: 0, lagen: 0, ausfahrt: 0, orte: new Set(), felder: new Map(), sieger: new Map(), keime: 0 };
  const falsch = new Set();
  /** Ein Rad an dieser Stelle, mit dem nächsten Gebot in drei Sekunden, und nichts davon bleibt. */
  const probe = (spiel = g) => {
    const bid = spiel.T.bid;
    spiel.T.bid = 3;
    const r = radFaellig(spiel);
    spiel.T.bid = bid;
    Object.assign(spiel.memes, { rad: null, radOffen: null, radT: Infinity });
    return r;
  };
  /** Kurz vor einer Ausfahrt, die das Navi nimmt, dreht keins – ohne diese Regel (ausfahrt: 0) drehte dort eins. */
  const vorAusfahrt = (spiel) => {
    const nx = spiel.navi.trip.nextExit();
    if (!nx || !nx.exit || nx.dist >= 15 * spiel.player.speed) return;
    ok(probe(spiel) === null, `Auswahl: ${(nx.dist / spiel.player.speed).toFixed(0)} s vor der Ausfahrt des Navis beginnt ein Rad`);
    const alt = RAD.ausfahrt;
    RAD.ausfahrt = 0;
    if (probe(spiel)) n.ausfahrt++;
    RAD.ausfahrt = alt;
  };
  m.radT = Infinity;
  for (let i = 0; i < 60 * 12 && S.step(5); i++) {
    vorAusfahrt(g);
    if (i % 12 !== 11 || g.T.bid < 1) continue;
    // das Rad an dieser Stelle viele Male neu drehen lassen
    let hier = 0;
    for (let k = 0; k < 40; k++) {
      const r = probe();
      if (!r) break;
      hier++;
      const hi = taktFenster(nv.budget).hi - TAKT.reserve;
      const ziele = g.bidTargets();
      if (r.list.length < RAD.felder[0] || r.list.length > RAD.felder[1]) falsch.add(`${r.list.length} Felder`);
      if (new Set(r.list).size !== r.list.length) falsch.add('ein Ort steht zweimal darauf');
      if (r.list.includes(nv.target)) falsch.add(`das Navi-Ziel ${nv.target.name} steht darauf`);
      if (r.orte !== je.size) falsch.add(`das Schild zählt ${r.orte} statt ${je.size} Orte`);
      for (const t of r.list) {
        n.orte.add(t.name);
        if (!je.has(places[t.place].key)) falsch.add(`${t.name}: darauf hat nie jemand geboten`);
        if (!ziele.includes(t)) falsch.add(`${t.name}: darauf kann gerade niemand bieten`);
        // (die ersten Räder je Stelle: Der Weg wird für jeden Ort eigens nachgerechnet)
        if (k < 4 && nv.trip.whatIf(t.place).secs > hi) falsch.add(`${t.name}: passt nicht in die Runde`);
      }
      n.felder.set(r.list.length, (n.felder.get(r.list.length) || 0) + 1);
      const q = `${r.list.length}/${r.sieg}`;
      n.sieger.set(q, (n.sieger.get(q) || 0) + 1);
    }
    n.raeder += hier;
    n.lagen += hier > 0;
  }
  for (const f of falsch) ok(false, 'Auswahl: ' + f);
  ok(n.lagen >= 6 && n.raeder >= 240, `Auswahl: nur ${n.raeder} Räder an ${n.lagen} Stellen (der Fall prüft wenig)`);
  // (Ob in diesen Minuten eine Ausfahrt kommt, an der sonst eins drehte, hängt am Keim. Dann zeigt es ein anderer Stream.
  // 22.12.2026: Nach neuen Durchsagen, die anders lang sind, kam mit Keim 6 keine mehr.)
  for (let seed = 7; !n.ausfahrt && seed < 17; seed++) {
    const T = makeStream({ driver: DRIVERS.mittel, seed, endless: true, live: true });
    vielfahrer(T.game);
    T.game.save.geboten = { ...g.save.geboten };
    T.game.memes.radT = Infinity;
    for (let i = 0; !n.ausfahrt && i < 60 * 12 && T.step(5); i++) vorAusfahrt(T.game);
    n.keime = seed - 6;
  }
  ok(n.ausfahrt > 0, 'Auswahl: Vor keiner Ausfahrt hätte sonst ein Rad gedreht (der Fall prüft nichts)');
  ok(n.orte.size >= 40, `Auswahl: Auf ${n.raeder} Rädern standen nur ${n.orte.size} verschiedene Orte`);
  // jedes Feld kann gewinnen, keins gewinnt viel zu oft. Die Grenze liegt viereinhalb Standardfehler neben dem Erwarteten:
  // Fest bei 0,45 und 1,75 fiel mit gut 100 Rädern zu sechs Feldern jedes vierzigste Mal eins heraus (Verschiebung 3 der
  // Rüttel-Probe am 22.12.2026), und mit 700 Rädern fiel ein Feld, das nur halb so oft gewinnt, gerade noch durch.
  let geprueft = 0;
  for (const [felder, anzahl] of n.felder) {
    const soll = anzahl / felder;
    const grenze = 4.5 * Math.sqrt(soll * (1 - 1 / felder));
    if (grenze > soll) continue;
    geprueft += anzahl;
    for (let i = 0; i < felder; i++) {
      const siege = n.sieger.get(`${felder}/${i}`) || 0;
      ok(Math.abs(siege - soll) <= grenze, `Auswahl: Feld ${i} von ${felder} gewinnt ${siege}-mal, erwartet ${soll.toFixed(0)} ± ${grenze.toFixed(0)}`);
    }
  }
  ok(geprueft >= 200, `Auswahl: Nur für ${geprueft} von ${n.raeder} Rädern geprüft, welches Feld gewinnt`);
  // zu wenige Orte, auf die je geboten wurde: kein Rad
  const wenig = nv.targets.filter((t) => t !== nv.target).slice(0, 4);
  g.save.geboten = Object.fromEntries(wenig.map((t) => [places[t.place].key, 3]));
  ok(radFaellig(g) === null && !m.radOrte(jeGeboten(g.save)).some((t) => !wenig.includes(t)), 'Auswahl: Ein Rad mit weniger als fünf Orten');

  // Die Sätze des Chats: zwei verschiedene je Rad; „Bitte nicht Siegen“ nur, wenn Siegen darauf steht
  const siegen = nv.targets.find((t) => t.special === 'siegen');
  const texte = [];
  const [later, say] = [g.later, m.say];
  g.later = (s, fn) => fn();
  m.say = (text) => texts.push(text);
  let texts = texte;
  let mit = 0;
  for (const auf of [false, true]) {
    const list = [...wenig.filter((t) => t !== siegen), ...(auf ? [siegen] : [])];
    for (let k = 0; k < 150; k++) {
      texts = [];
      m.radSpende('Prüfer', 5, list);
      ok(texts.length === 2 && texts[0] !== texts[1], `Chat zum Rad: „${texts.join('“, „')}“`);
      if (texts.includes(GLUECKSRAD.siegen)) {
        ok(auf, 'Chat zum Rad: „Bitte nicht Siegen“, obwohl Siegen nicht auf dem Rad steht');
        mit++;
      }
    }
  }
  [g.later, m.say] = [later, say];
  ok(mit > 10, `Chat zum Rad: „Bitte nicht Siegen“ kam mit Siegen auf dem Rad nur ${mit}×`);
  console.log(`  Auswahl: ${n.raeder} Räder an ${n.lagen} Stellen, ${n.orte.size} verschiedene Orte, Felder ${[...n.felder].sort((a, b) => a[0] - b[0]).map(([f, z]) => `${f}: ${z}×`).join(', ')}; ${n.ausfahrt}× hielt es eine Ausfahrt auf`);
}

// --- Kein Rad, das der Zuschlag gleich wieder abbricht -----------------------------------------------------------------
// In jedem Bild der langen Streams unten ist ein Rad fällig: Dürfte es beginnen, muss es stehen, ehe der Zuschlag fällt.
// Vorher begann eins, das die 20 s vor der Ausfahrt aufgehalten hatten, im ersten Bild der Ausfahrt zum Ziel – dort fällt
// der Zuschlag –, und der Zuschauer sah für seine Spende nur ein Aufblitzen (22.12.2026).
const zuschlaege = { ausfahrt: 0, km: 0, sonst: 0 };
/**
 * Passt im Stream g darauf auf. Gefragt wird updateRad selbst, aber ohne Platz am Rand (ui.js radPlatz): Dann stellt es
 * nur seine Uhr radT nach, und am Stream ändert sich nichts. Was gerade los ist (ein Rennen, OMI spricht, ein kleines
 * Gebot), zählt nicht mit, auch nicht die Fahrzeit bis zum Ziel (RAD.drive: meist fällt der Zuschlag bei 5 km erst
 * danach): Es bleibt, wo der Wagen fährt und wann der Zuschlag fällt.
 */
function zuschlagWacht(g, seed) {
  const { navi: nv, memes: m, auction: A, zuschlag } = g;
  const updateRad = m.updateRad.bind(m);
  let frage = false;
  for (const k of ['rennenLaeuft', 'zwischenOffen']) {
    const f = g[k];
    g[k] = () => !frage && f.call(g);
  }
  let zuletzt = -Infinity; // wann zuletzt ein Rad beginnen durfte
  let ziel = null;
  m.updateRad = () => {
    // (ein neues Gebot: Ein Rad, das vorher begonnen hätte, hätte es aufgehalten)
    if (nv.target !== ziel) zuletzt = -Infinity;
    ziel = nv.target;
    if (!m.rad) {
      const { voiceUntil, siegenGegen } = g;
      const { radPlatz } = g.ui;
      const { said } = A;
      const { bid } = nv;
      const { radT } = m;
      const { drive } = RAD;
      frage = true;
      Object.assign(g, { voiceUntil: 0, siegenGegen: null });
      g.ui.radPlatz = () => null;
      A.said = null;
      nv.bid = Math.max(bid, RAD.minBid);
      RAD.drive = 0;
      m.radT = 0;
      updateRad();
      if (m.radT > 0) zuletzt = g.t;
      frage = false;
      Object.assign(g, { voiceUntil, siegenGegen });
      g.ui.radPlatz = radPlatz;
      A.said = said;
      nv.bid = bid;
      RAD.drive = drive;
      m.radT = radT;
    }
    updateRad();
  };
  g.zuschlag = (abfahrt, fern) => {
    // (ein Fernziel bekommt den Zuschlag mit seinem Gebot, und das wartet, solange ein Rad dreht)
    if (!fern) {
      const grund = abfahrt ? 'ausfahrt' : nv.km <= AUKTION.lock ? 'km' : 'sonst';
      zuschlaege[grund]++;
      const wo = { ausfahrt: 'an der Ausfahrt zum Ziel', km: '5 km vor dem Brunnen', sonst: 'nach dem Ziel-Takt oder einer Abstimmung' }[grund];
      ok(g.t - zuletzt > RAD_STEHT, `Zuschlag (Keim ${seed}, ${g.t.toFixed(0)} s) ${wo}: Noch ${(g.t - zuletzt).toFixed(2)} s vorher durfte ein Rad beginnen, das ${RAD_STEHT} s dreht`);
    }
    return zuschlag.call(g, abfahrt, fern);
  };
}

// --- Erst nach BrunnenTV an zehn verschiedenen Orten ------------------------------------------------------------------
// Acht Orte stehen im Album, an zweien davon liefen zwei Folgen: zehn Folgen, aber nur acht Orte. Ein Rad ist in jedem Bild
// fällig, und auf jeden Ort wurde schon geboten – es hält nur noch die Zahl der Orte auf.
{
  const acht = places.filter((p) => p.name !== 'Erlensee').slice(0, 8);
  const album = [...acht, acht[0], acht[1]].map((p) => ({ p: p.key }));
  // (passt gerade alles außer dem Platz am Rand? Ohne ihn stellt updateRad nur seine Uhr radT nach)
  const passt = (g) => {
    g.ui.radPlatz = () => null;
    g.memes.radT = 0;
    g.memes.updateRad();
    delete g.ui.radPlatz;
    return g.memes.radT > 0;
  };
  const zeilen = [];
  // (zwei Streams mit einem ersten Rad: Selten passt in einem über Stunden nichts zusammen, dann zählt der nächste. Mit der
  // Verschiebung 3 der Rüttel-Probe kam am 22.12.2026 in Keim 3 bis zur zweiten Stunde keins.)
  for (const seed of [3, 8, 13, 18, 23, 28]) {
    if (zeilen.length === 2) break;
    const S = makeStream({ driver: DRIVERS.zuegig, seed, endless: true, live: true, album });
    const g = S.game;
    const nv = g.navi;
    const m = g.memes;
    g.save.geboten = Object.fromEntries(places.map((p) => [p.key, 1]));
    ok(nv.besuchteBrunnen() === 8, `Zehn Brunnen: Im Album stehen acht Orte, gezählt werden ${nv.besuchteBrunnen()}`);
    while (g.t < 7200 && !m.rad && S.step(0.5)) m.radT = Math.min(m.radT, g.t);
    const orte = new Set([...album.map((e) => e.p), ...S.log.tv.map((e) => ort(e.name)?.key)].filter(Boolean)).size;
    if (!m.rad) continue;
    ok(orte >= 10, `Zehn Brunnen (Keim ${seed}): erstes Rad nach BrunnenTV an ${orte} verschiedenen Orten`);
    zeilen.push(`Keim ${seed}: nach ${orte} Orten (${(g.t / 60).toFixed(0)} min)`);
    // Gegenprobe im selben Stream, wenn sonst alles passt: Mit neun Orten dreht es nicht, mit zehn
    m.rad = null;
    for (let k = 0; k < 7200 && !passt(g); k++) S.step(0.5);
    const mit = (n) => {
      nv.besuchteBrunnen = () => n;
      const r = passt(g);
      delete nv.besuchteBrunnen;
      return r;
    };
    ok(!mit(9) && mit(10), `Zehn Brunnen (Keim ${seed}): Mit neun Orten ${mit(9) ? 'dreht es' : 'dreht es nicht'}, mit zehn ${mit(10) ? 'dreht es' : 'dreht es nicht'}`);
  }
  ok(zeilen.length === 2, `Zehn Brunnen: In sechs Streams kam nur in ${zeilen.length} ein erstes Rad`);
  console.log(`  Zehn Brunnen: ${zeilen.join(' · ')}`);
}

// --- Von der Spende bis zum neuen Ziel, und was ein Abbruch kostet -------------------------------------------
{
  const n = { rad: 0, spenden: 0, cent: 0, platz: 0, klack: [], ab: { funk: 0, szene: 0, ueberfahrt: 0 }, nachgeholt: 0 };
  // Wie oft ein Rad beginnen könnte, hängt am Stream: gemessen in 7 bis 34 % der Zeit, am Stück bis 54 Minuten gar nicht.
  // Reichen zwei Streams nicht für jede Lage, kommt der nächste dazu (bis 22.12.2026 blieb es bei zweien, und mit der
  // Verschiebung 2 der Rüttel-Probe drehten darin nur fünf Räder bis zum neuen Ziel, Issue 236).
  const gebaut = () => n.rad >= 6 && n.ab.funk > 0 && n.ab.szene > 0 && n.ab.ueberfahrt > 0 && n.nachgeholt >= 3 && n.cent >= 6 && n.platz >= 6;
  for (const [i, seed] of [4, 9, 14, 19, 24, 29].entries()) {
    if (i >= 2 && gebaut()) break;
    const S = makeStream({ driver: DRIVERS.mittel, seed, endless: true, live: true });
    const g = S.game;
    const nv = g.navi;
    const m = g.memes;
    vielfahrer(g);
    zuschlagWacht(g, seed);
    let klack = [];
    g.audio.radKlack = () => klack.push(g.t);
    const spenden = [];
    const donate = g.donate;
    g.donate = (name, amount, wofuer, ...r) => (wofuer === 'das Glücksrad' && spenden.push({ t: g.t, name, amount, bid: nv.bid }), donate.call(g, name, amount, wofuer, ...r));
    let c = null; // das Rad, das gerade dreht
    let naechst = 600;
    let stoer = null; // was das laufende Rad unterbricht (reihum), und wann
    const arten = ['ohne', 'funk', 'ohne', 'szene', 'ueberfahrt'];
    // (jede Störung liegt als eigene Eigenschaft auf dem Spiel und geht danach spurlos wieder weg)
    const stoerung = {
      funk: [() => (g.funkloch = 1), () => (g.funkloch = 0)],
      szene: [() => (m.scene = () => true), () => delete m.scene],
      ueberfahrt: [() => Object.defineProperty(nv, 'crossingLocked', { value: true, configurable: true }), () => delete nv.crossingLocked],
    };
    m.radT = Infinity;
    while (g.t < 75 * 60) {
      if (c && stoer && g.t > c.r.t0 + 2.5) stoerung[stoer][0]();
      const offen = m.radOffen;
      if (!S.step(1 / 30)) break;
      if (!c && !m.rad && !offen && g.t > naechst) {
        // fällig – und das nächste Gebot käme in drei Sekunden, also mitten im Dreh
        const bid = g.T.bid;
        g.T.bid = Math.min(bid, 3);
        // (gerade nirgends Platz am Rand, ui.js radPlatz: Es wartet, und niemand spendet dafür. Die Uhr radT stellt es
        // nur, wenn sonst alles passte)
        const vor = spenden.length;
        g.ui.radPlatz = () => null;
        ok(radFaellig(g) === null && spenden.length === vor, `Rad (Keim ${seed}, ${g.t.toFixed(0)} s): dreht, obwohl es nirgends Platz hat`);
        if (m.radT === g.t + RAD.warte) n.platz++;
        delete g.ui.radPlatz;
        if (!radFaellig(g)) g.T.bid = bid;
        m.radT = Infinity;
      }
      const tag = `Rad (Keim ${seed}, ${g.t.toFixed(0)} s)`;
      if (!c && m.rad) {
        const r = m.rad;
        c = { r, ziel: nv.target, bid: nv.gebot, changes: g.stats.naviChanges, offen, spenden: spenden.length, sektion: S.trip.section };
        klack = [];
        const sp = spenden.at(-1);
        if (offen) {
          // die nachgeholte Drehung: derselbe Spender, derselbe Betrag, keine zweite Spende
          ok(r.name === offen.name && r.amount === offen.amount && !(sp && sp.t === g.t), `${tag}: Die schon bezahlte Drehung von ${offen.name} kostet noch einmal`);
          n.nachgeholt++;
        } else {
          stoer = arten[n.spenden++ % arten.length];
          if (stoer === 'ohne') stoer = null;
          ok(sp && sp.t === g.t && sp.name === r.name, `${tag}: Das Rad dreht ohne Spende`);
          const anteil = sp.amount / sp.bid;
          ok(anteil >= 0.4999 && anteil <= 0.8001, `${tag}: gespendet sind ${(anteil * 100).toFixed(0)} % des führenden Gebots`);
          ok(S.log.chat.some((l) => l.t === g.t && l.bot === 'james' && l.text.includes(r.name) && l.text.startsWith('🎡')), `${tag}: James meldet die Spende nicht`);
        }
        ok(nv.besuchteBrunnen() >= 10 && !nv.opening && !nv.stopping && !g.tv, `${tag}: dreht zur falschen Zeit`);
        continue;
      }
      if (!c) continue;
      if (m.rad === c.r) {
        // solange es dreht: dasselbe Ziel, kein Gebot – auch nicht einen Cent mehr (ziel.js centMehr) –, keine Ausfahrt
        if (!c.cent && !nv.cent && g.t > c.r.t0 + 1) {
          c.cent = true;
          n.cent++;
          ok(g.centMehr(nv.bidder, nv.target) === false, `${tag}: Ein Cent mehr fürs alte Ziel, während das Rad dreht`);
        }
        ok(nv.target === c.ziel && g.stats.naviChanges === c.changes, `${tag}: Ziel oder Gebot ändert sich, während das Rad dreht`);
        ok(S.trip.section.kind === c.sektion.kind || S.trip.section.kind !== 'ramp', `${tag}: Das Navi nimmt eine Ausfahrt, während das Rad dreht`);
        continue;
      }
      // (auch von selbst hält es an, wenn im Dreh etwas dazwischenkommt: Ein Funkloch begann eine halbe Sekunde vor dem
      // Halt. Rüttel-Probe, 22.12.2026, Verschiebung 18)
      const gestoert = stoer && c.r.ab > c.r.t0 + 2.5;
      if (stoer || c.r.ab !== undefined) {
        const was = gestoert ? stoer : 'von selbst';
        ok(gestoert || !m.radFrei(), `${tag}: Das Rad hält an, obwohl nichts dazwischenkam`);
        ok(m.radStand === c.r && c.r.ab !== undefined && nv.target === c.ziel, `${tag}: Der Abbruch (${was}) setzt trotzdem ein Ziel`);
        ok(m.radOffen && m.radOffen.name === c.r.name && m.radOffen.amount === c.r.amount, `${tag}: Nach dem Abbruch (${was}) ist die bezahlte Drehung vergessen`);
        if (gestoert) {
          n.ab[stoer]++;
          stoerung[stoer][1]();
        }
        // (die bezahlte Drehung holt der Stream von selbst nach, sobald es wieder geht)
        ok(m.radT <= g.t + RAD.warte, `${tag}: Nach dem Abbruch (${was}) wartet die bezahlte Drehung noch ${(m.radT - g.t).toFixed(0)} s`);
        naechst = Infinity;
      } else {
        ok(g.t >= c.r.steht && nv.target === c.r.win, `${tag}: Das Rad steht auf ${c.r.win.name}, das Navi fährt nach ${nv.target && nv.target.name}`);
        ok(nv.gebot === c.bid && g.stats.naviChanges === c.changes, `${tag}: Das Rad zählt als Gebot`);
        ok(g.T.bid >= RAD_ZEIT.gebot - 0.1, `${tag}: ${g.T.bid.toFixed(1)} s nach dem Halt kommt schon das nächste Gebot`);
        n.klack.push(klack.length);
        n.rad++;
        naechst = g.t + 200;
        m.radT = Infinity;
      }
      // das Klacken: an jedem Stift, nie zwei in einem Augenblick
      ok(klack.every((t, i) => !i || t - klack[i - 1] >= 0.044), `${tag}: Zwei Stifte klacken fast zugleich`);
      // (wie viele, zählt nur ein Rad, das bis zum Ziel drehte: Nach zwei Sekunden begann von selbst ein Funkloch, und es hielt
      // nach elf Klacks an. Rüttel-Probe, 23.12.2026, Verschiebung 3)
      if (c.r.ab === undefined) ok(klack.length >= 12 && klack.length <= 4.6 * c.r.list.length, `${tag}: ${klack.length} Klacks bei ${c.r.list.length} Feldern`);
      ok(spenden.length === c.spenden, `${tag}: Während des Rads kam eine zweite Spende dafür`);
      c = stoer = null;
    }
    // jedes Gebot steht im Spielstand
    const summe = Object.values(g.save.geboten).reduce((a, b) => a + b, 0) - places.length;
    ok(summe === g.stats.naviChanges && summe > 20, `Spielstand (Keim ${seed}): ${summe} Gebote gemerkt, gefallen sind ${g.stats.naviChanges}`);
  }
  ok(gebaut(), `Rad im Stream: zu wenig gebaut (${JSON.stringify(n)})`);
  console.log(`  Im Stream: ${n.rad} Räder bis zum neuen Ziel (${Math.min(...n.klack)} bis ${Math.max(...n.klack)} Klacks), unterbrochen durch Funkloch ${n.ab.funk}×, Szene ${n.ab.szene}×, Überfahrt ${n.ab.ueberfahrt}×, ${n.nachgeholt} Drehungen ohne neue Spende nachgeholt`);
}

// --- Erst sagt OMI das Ziel an, dann dreht das Rad ---------------------------------------------------------------------
// Mit der echten Sprachausgabe (speech.js) auf der Spielzeit. Das Rad wird hier immer in dem Augenblick fällig, in dem ein
// Gebot fällt: OMI hat das neue Ziel noch nicht angesagt, oft spricht noch jemand anderes. Im gefilmten Spiel kam ihre
// Navi-Durchsage dann mitten im Dreh, mit dem Ziel, das eine Handvoll Sekunden später nicht mehr galt.
{
  const echt = { jetzt: performance.now, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
  const n = { gebote: 0, rad: 0, gewartet: 0, warten: 0, danach: 0 };
  let spiel = null;
  let wecker = [];
  let nr = 0;
  const ms = () => (spiel ? spiel.t * 1000 : 0);
  // (sechs Streams, und weitere, bis jede Lage vorkam, höchstens zehn: An der Ausfahrt zum Ziel fiel in 13 von 30 Streams
  // kein Zuschlag. In den acht, die dieser Prüfstand mindestens fährt, fehlte er also in einem von 800 Läufen, 22.12.2026)
  const gebaut = () => n.rad >= 6 && n.gewartet >= 4 && n.danach >= 4;
  const gefallen = () => zuschlaege.ausfahrt >= 1 && zuschlaege.km >= 1;
  try {
    performance.now = ms;
    globalThis.setTimeout = (fn, nach = 0) => (wecker.push({ nr: ++nr, um: ms() + Math.max(0, nach), fn }), nr);
    globalThis.clearTimeout = (id) => (wecker = wecker.filter((w) => w.nr !== id));
    for (const [i, seed] of [4, 5, 7, 8, 11, 12, 13, 14, 15, 16].entries()) {
      if (i >= 6 && gebaut() && gefallen()) break;
      wecker = [];
      const S = makeStream({ driver: DRIVERS.zuegig, seed, endless: true, live: true });
      const g = (spiel = S.game);
      const m = g.memes;
      vielfahrer(g);
      zuschlagWacht(g, seed);
      // (wie in einer Runde, in der kein Zwischenstopp mehr kommen kann: Sonst wartet das Rad ohnehin auf die Abstimmung)
      g.zwischenOffen = () => false;
      const sp = (g.speech = new Speech());
      // jede Navi-Durchsage: wann sie begann, wie lange sie dauert, welches Ziel sie nennt
      const navi = [];
      const say = sp.say.bind(sp);
      sp.say = (text, voice, o = {}) =>
        say(text, voice, { ...o, onStart: (d, x = text) => (x.startsWith('Das Naviziel') && navi.push({ t: g.t, bis: g.t + d, text: x }), o.onStart?.(d, x)) });
      let gebote = 0;
      let seit = null; // seit wann ein Rad fällig ist: Da fiel das Gebot
      let c = null; // das Rad, das dreht, und wie viele Durchsagen es davor gab
      let vorbei = null; // das Rad, das stand: Als Nächstes sagt OMI seinen Ort an
      m.radT = Infinity;
      while (g.t < 40 * 60) {
        if (!S.step(1 / 30)) break;
        for (;;) {
          wecker.sort((a, b) => a.um - b.um || a.nr - b.nr);
          if (!wecker.length || wecker[0].um > ms()) break;
          wecker.shift().fn();
        }
        const tag = `Ansage (Keim ${seed}, ${g.t.toFixed(0)} s)`;
        if (g.stats.naviChanges !== gebote) {
          gebote = g.stats.naviChanges;
          n.gebote++;
          vorbei = null;
          if (!m.rad) {
            m.radT = g.t;
            seit = g.t;
          }
        }
        if (vorbei && navi.length > vorbei.n) {
          ok(navi[vorbei.n].text.endsWith(` Das neue Ziel lautet ${vorbei.ort}.`), `${tag}: Das Rad stand auf ${vorbei.ort}, OMI sagt „${navi[vorbei.n].text}“`);
          n.danach++;
          vorbei = null;
        }
        if (m.rad && !c) {
          c = { r: m.rad, n: navi.length };
          n.rad++;
          if (g.t - seit > 1) n.gewartet++;
          n.warten = Math.max(n.warten, g.t - seit);
          const letzte = navi.at(-1);
          ok(!g.auction.said || g.auction.said.gesagt, `${tag}: Das Rad dreht, und OMI hat ${g.navi.target.name} noch nicht angesagt`);
          ok(!letzte || letzte.bis <= g.t, `${tag}: Das Rad dreht, während OMI „${letzte && letzte.text}“ sagt`);
        } else if (c && !m.rad) {
          ok(navi.slice(c.n).every((x) => x.t >= c.r.steht), `${tag}: Während das Rad dreht, sagt OMI „${navi.at(-1).text}“`);
          if (c.r.ab === undefined) vorbei = { ort: c.r.win.name, n: navi.length };
          c = null;
        }
      }
      sp.stopAll();
    }
  } finally {
    performance.now = echt.jetzt;
    globalThis.setTimeout = echt.setTimeout;
    globalThis.clearTimeout = echt.clearTimeout;
  }
  ok(gebaut(), `Erst die Ansage: zu wenig gebaut (${JSON.stringify(n)})`);
  ok(gefallen(), `Zuschlag: zu wenig gebaut (${JSON.stringify(zuschlaege)})`);
  console.log(`  Zuschlag: ${zuschlaege.ausfahrt} an der Ausfahrt zum Ziel, ${zuschlaege.km} auf den letzten 5 km, ${zuschlaege.sonst} sonst – kein Rad durfte kurz vorher noch beginnen`);
  console.log(`  Ansage: ${n.rad} Räder, fällig jeweils mit dem Gebot: ${n.gewartet} warteten auf OMI (höchstens ${n.warten.toFixed(0)} s), danach sagte sie ${n.danach}× den Ort des Rads an`);
}

// --- Der Spielstand merkt sich jeden gebotenen Ort --------------------------------------------------------------------
{
  const s = {};
  merkGebot(s, 'a');
  merkGebot(s, 'a');
  merkGebot(s, 'b');
  merkGebot(null, 'a');
  merkGebot(s, '');
  ok(JSON.stringify(s) === '{"geboten":{"a":2,"b":1}}', `Spielstand: ${JSON.stringify(s)}`);
  ok([...jeGeboten({ geboten: { a: 2, b: 0 }, album: { ziele: { c: 1, a: 4, d: 0 } } })].sort().join() === 'a,c', 'Spielstand: Die Orte aus dem Album zählen nicht oder Nullen zählen mit');
  ok(jeGeboten(null).size === 0 && jeGeboten({}).size === 0, 'Spielstand: Ein leerer Stand wirft');
  // ein alter Stand ohne das Feld, ein kaputtes Feld
  const roh = (geboten) => JSON.stringify({ ...DEFAULT_SAVE, wallet: 5, ...(geboten === undefined ? { geboten: undefined } : { geboten }) });
  ok(JSON.stringify(parseSave(roh(undefined)).geboten) === '{}', 'Spielstand: Ein Stand von früher bekommt kein leeres Feld');
  const sauber = parseSave(roh({ x: 3, y: 'viele', z: -2, w: null })).geboten;
  ok(JSON.stringify(sauber) === '{"x":3}', `Spielstand: Aus einem kaputten Feld wird ${JSON.stringify(sauber)}`);
  // zwei Tabs: Beide zählen
  const basis = { ...DEFAULT_SAVE, geboten: { a: 1 } };
  const eins = { ...basis, geboten: { a: 3, b: 1 } };
  const zwei = { ...basis, geboten: { a: 2, c: 5 } };
  const beide = mergeSave(basis, eins, zwei).geboten;
  ok(beide.a === 4 && beide.b === 1 && beide.c === 5, `Spielstand: Aus zwei Tabs wird ${JSON.stringify(beide)}`);
  const d = saveDelta(basis, eins);
  const nach = applyDelta(d, zwei).geboten;
  ok(nach.a === 4 && nach.b === 1 && nach.c === 5, `Spielstand: Die Änderung eines Tabs ergibt ${JSON.stringify(nach)}`);
}

// --- Der Platz: am linken Rand oder im Feld des Chats, nie in der Bildschirmmitte -------------------------------------
installHud();
const fenster = { touch: false };
globalThis.matchMedia = () => ({
  get matches() {
    return fenster.touch;
  },
});
const { UI } = await import('../src/ui/ui.js');
const { radFarben, malScheibe, radName, zweiZeilen } = await import('../src/ui/gluecksrad.js');
const ui = new UI(document.body);
const kasten = (left, top, right, bottom) => ({ left, top, right, bottom, width: right - left, height: bottom - top, x: left, y: top });
const knopf = document.createElement('div');
knopf.className = 'touch';
const taste = document.createElement('button');
knopf.appendChild(taste);
document.body.appendChild(knopf);
/** Das HUD in einem Fenster W × H: mit den Maßen aus sicht.js, die der Browser misst (tools/sicht-check.js prüft sie dort). */
const stelle = (W, H, touch, drohne) => {
  window.innerWidth = W;
  window.innerHeight = H;
  fenster.touch = touch;
  const narrow = isNarrow(W, H);
  ui.hud.classList.toggle('hud-narrow', narrow);
  // (hochkant bis 760 px endet das Info-Feld vor dem Chat: style.css .hud-info, max-width)
  const info = Math.min(infoWidth(W, H), W <= 760 && H >= W ? 0.58 * W - 42 : Infinity);
  ui.infoEl.getBoundingClientRect = () => kasten(14, 14, 14 + info, infoBottom(W, H));
  ui.droneHud.el.classList.toggle('on', drohne);
  ui.droneHud.el.classList.toggle('over-chat', drohne && narrow);
  ui.fc.target = ui.facecamTarget();
  taste.getBoundingClientRect = () => (touch ? kasten(14, H - touchTop(W, H), 14 + 0.2 * W, H - 14) : kasten(0, 0, 0, 0));
  return narrow;
};
{
  const falsch = new Set();
  const n = { formate: 0, links: 0, chat: 0, keins: 0 };
  const pruefe = (W, H, touch, drohne, rahmen) => {
    const narrow = stelle(W, H, touch, drohne);
    const P = ui.radPlatz();
    n.formate++;
    if (!P) {
      n.keins++;
      return null;
    }
    n[P.ort]++;
    const tag = `${W} × ${H}${touch ? ' Touch' : ''}${drohne ? ' Drohne' : ''}${rahmen ? ' ' + rahmen : ''}: ${P.ort} ${P.left}–${P.left + P.width} × ${P.top}–${P.top + P.height}`;
    const box = kasten(P.left, P.top, P.left + P.width, P.top + P.height);
    if (box.left < 0 || box.top < 0 || box.right > W || box.bottom > H) falsch.add(tag + ' ragt aus dem Bild');
    if (overlap(box, freeView(W, H, { touch }))) falsch.add(tag + ' liegt in der freien Sicht');
    // (die Bildschirmmitte selbst, ganz ohne sicht.js: das mittlere Viertel der Breite im mittleren Drittel der Höhe)
    if (overlap(box, kasten(W * 0.375, H / 3, W * 0.625, (2 * H) / 3))) falsch.add(tag + ' liegt in der Bildschirmmitte');
    if (overlap(box, ui.infoEl.getBoundingClientRect())) falsch.add(tag + ' liegt auf dem Info-Feld');
    const fc = ui.fc.target;
    if (fc && overlap(box, kasten(fc.x, fc.y, fc.x + fc.w, fc.y + fc.h))) falsch.add(tag + ' liegt auf der Facecam');
    // (unten in der Mitte spricht jemand: In schmalen Fenstern reicht sein Untertitel bis in die linke Spalte)
    if (P.ort === 'links' && box.bottom > freeView(W, H, { touch }).bottom) falsch.add(tag + ' reicht in den Streifen der Untertitel');
    if (touch && overlap(box, taste.getBoundingClientRect())) falsch.add(tag + ' liegt auf den Touch-Knöpfen');
    if (drohne) {
      const D = droneHud(W, H, { touch, narrow });
      if (overlap(box, kasten(D.left, D.top, D.left + D.width, D.top + D.height))) falsch.add(tag + ' liegt auf Tacho und Karte');
    }
    // es bleibt, wo es ist, solange der Platz passt
    if (ui.radPlatz(P) !== P) falsch.add(tag + ' springt im nächsten Bild');
    return P;
  };
  const rahmen = [null, ...RAHMEN.filter((r) => ['rosen', 'briefmarke', 'pappkarton', 'lego'].includes(r.id))];
  ok(rahmen.length >= 4, `Platz: nur ${rahmen.length - 1} Rahmen zum Prüfen gefunden`);
  for (const r of rahmen) {
    for (const alt of ui.rahmenList) alt.el.remove();
    ui.rahmenList.length = 0;
    if (r) ui.rahmen(r, 'Prüfstand');
    for (const touch of [false, true]) for (const drohne of [false, true]) for (let W = 320; W <= 2600; W += 40) for (let H = 300; H <= 1600; H += 40) pruefe(W, H, touch, drohne, r && r.id);
  }
  for (const alt of ui.rahmenList) alt.el.remove();
  ui.rahmenList.length = 0;
  for (const f of [...falsch].slice(0, 12)) ok(false, 'Platz: ' + f);
  ok(falsch.size === 0, `Platz: ${falsch.size} Fälle falsch`);
  ok(n.links > 10000 && n.chat > 1000, `Platz: ${JSON.stringify(n)}`);
  // in den üblichen Fenstern ist immer Platz, am Rechner groß genug für die Namen und links wie im Vorbild
  const FORMATE = [
    [1920, 1080], [2560, 1440], [2560, 1080], [1366, 768], [1280, 720], [1536, 864], [1440, 900], [1680, 1050], [1024, 768], [1280, 540], [1024, 600], [800, 600],
    [844, 390, true], [667, 375, true], [932, 430, true], [740, 360, true], [390, 844, true], [360, 640, true], [412, 915, true], [768, 1024, true], [1024, 768, true], [820, 1180, true], [1180, 820, true],
  ];
  const zeilen = [];
  for (const [W, H, touch = false] of FORMATE) {
    for (const drohne of [false, true]) {
      const P = pruefe(W, H, touch, drohne, null);
      if (!ok(P, `Platz: ${W} × ${H}${touch ? ' Touch' : ''}${drohne ? ' Drohne' : ''}: keiner`)) continue;
      if (!touch) ok(P.ort === 'links' && P.d >= 120, `Platz: ${W} × ${H}${drohne ? ' Drohne' : ''}: ${P.ort}, ${P.d} px`);
      if (!drohne) zeilen.push(`${W} × ${H}${touch ? 't' : ''} ${P.ort} ${P.d}`);
    }
  }
  for (const f of [...falsch].slice(0, 12)) ok(false, 'Platz: ' + f);
  console.log(`  Platz: ${n.formate} Lagen (Fenster × Touch × Ansicht × Rahmen): links ${n.links}, im Chat-Feld ${n.chat}, keiner ${n.keins}`);
  console.log(`    Durchmesser in px: ${zeilen.join(' · ')}`);
  // „Bildhälfte abdecken“ über der linken Spalte: Das Rad weicht ins Chat-Feld aus oder wartet
  const haelfte = RAHMEN.find((r) => r.id === 'haelfte');
  stelle(1366, 768, false, false);
  let gedeckt = 0;
  for (let k = 0; k < 12; k++) {
    ui.rahmen(haelfte, 'Prüfstand');
    const links = ui.leftCovered();
    const P = ui.radPlatz();
    if (links) gedeckt++;
    ok(!links || !P || P.ort === 'chat', 'Platz: Das Rad dreht unter der abgedeckten Bildhälfte');
    for (const alt of ui.rahmenList) alt.el.remove();
    ui.rahmenList.length = 0;
  }
  ok(gedeckt > 0, 'Platz: „Bildhälfte abdecken“ lag nie über der linken Spalte (der Fall prüft nichts)');
}

// --- Die Einblendung: der Chat weicht genau so lange, das Schild nennt den Ort -----------------------------------------
{
  const list = ['Siegen', 'Trier', 'Berlin', 'Rothenburg ob der Tauber', 'Halle (Saale)', 'Essen'].map((name) => ({ name }));
  const R = ui.gluecksrad;
  const weg = () => R.el.classList.contains('hidden');
  const chatWeg = () => ui.hud.classList.contains('rad-im-chat');
  const dreh = (t0, sieg) => Object.assign(radLauf(list, sieg, t0, mulberry32(7)), { name: 'Prüfer', amount: 12.5, orte: 57 });
  const spiel = (t, rad = null, radStand = null) => ({ t, funkloch: 0, memes: { rad, radStand, scene: () => false } });
  for (const [W, H, touch, feld] of [[1366, 768, false, 'links'], [390, 844, true, 'chat']]) {
    stelle(W, H, touch, false);
    ui.reset();
    const tag = `Einblendung (${W} × ${H})`;
    const r = dreh(50, 3);
    ui.tickRad(1 / 60, spiel(49));
    ok(weg() && !chatWeg(), `${tag}: ohne Rad zu sehen`);
    const gesehen = new Set();
    let ortVorher = false;
    for (let t = 50; t < 50 + RAD_STEHT + RAD_ZEIT.zeigen + RAD_ZEIT.ab - 0.02; t += 1 / 60) {
      const steht = t >= r.steht;
      ui.tickRad(1 / 60, spiel(t, steht ? null : r, steht ? r : null));
      if (weg() || chatWeg() !== (feld === 'chat') || R.platz.ort !== feld) {
        ok(false, `${tag}: nach ${(t - 50).toFixed(1)} s ${weg() ? 'weg' : `im Feld ${R.platz.ort}, Chat ${chatWeg() ? 'weg' : 'da'}`}`);
        break;
      }
      const text = R.ort.textContent;
      gesehen.add(text);
      if (t < 51) ok(text === 'aus 57 je gebotenen Orten', `${tag}: am Anfang steht „${text}“ auf dem Schild`);
      else if (list.some((o) => o.name === text)) ortVorher = ortVorher || !steht;
      if (steht) ok(text === 'Rothenburg ob der Tauber' && R.el.classList.contains('steht'), `${tag}: Das Rad steht auf Rothenburg, das Schild nennt „${text}“`);
      else ok(!R.el.classList.contains('steht'), `${tag}: leuchtet, ehe es steht`);
    }
    ok(R.wer.textContent.includes('Prüfer'), `${tag}: Der Spender fehlt („${R.wer.textContent}“)`);
    ok(ortVorher && gesehen.size >= 4, `${tag}: Beim Auslaufen läuft der Ort nicht mit (${[...gesehen].join(', ')})`);
    ui.tickRad(1 / 60, spiel(50 + RAD_STEHT + RAD_ZEIT.zeigen + RAD_ZEIT.ab + 0.02, null, r));
    ok(weg() && !chatWeg(), `${tag}: bleibt nach dem Ausblenden stehen oder der Chat weg`);
    // mittendrin weg: Szene, Funkloch, Ende des Streams
    for (const [was, tut] of [
      ['eine Szene', () => ui.tickRad(1 / 60, { ...spiel(103, dreh(100, 1)), memes: { rad: dreh(100, 1), radStand: null, scene: () => true } })],
      ['ein Funkloch', () => ui.tickRad(1 / 60, { ...spiel(103, dreh(100, 1)), funkloch: 2 })],
      ['das Ende des Streams', () => ui.reset()],
      ['ein Bild ohne Spiel', () => ui.tickRad(1 / 60, null)],
    ]) {
      ui.tickRad(1 / 60, spiel(102, dreh(100, 1)));
      ok(!weg() && chatWeg() === (feld === 'chat'), `${tag}: dreht vor „${was}“ nicht`);
      tut();
      ok(weg() && !chatWeg(), `${tag}: Nach „${was}“ steht das Rad noch da oder der Chat bleibt weg`);
    }
  }
  // ist nirgends Platz (hier: das HUD ist aus), zeigt es nichts und der Chat bleibt
  stelle(1366, 768, false, false);
  ui.infoEl.getBoundingClientRect = () => kasten(0, 0, 0, 0);
  ui.tickRad(1 / 60, spiel(202, dreh(200, 1)));
  ok(weg() && !chatWeg() && ui.radPlatz() === null, 'Einblendung: ohne Platz trotzdem zu sehen');
  ui.reset();

  // Farben: Nachbarn verschieden, auch das letzte Feld vom ersten, und jeder Name lesbar
  const hell = (hex) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  for (let n = RAD.felder[0]; n <= RAD.felder[1]; n++) {
    const f = radFarben(n);
    ok(f.length === n && f.every(([a], i) => a !== f[(i + 1) % n][0]), `Farben (${n} Felder): zwei Nachbarn gleich oder zu wenige Farben`);
    for (const [grund, schrift] of f) {
      const [a, b] = [hell(grund), hell(schrift)].sort((x, y) => y - x);
      ok((a + 0.05) / (b + 0.05) >= 3.5, `Farben: Schrift ${schrift} auf ${grund} hat nur ${((a + 0.05) / (b + 0.05)).toFixed(2)} : 1`);
    }
  }
  // Namen: Jeder Ort der Karte bleibt auf jedem Rad in seinem Feld, zwischen Nabe und Ring; gekürzt wird nur auf kleinen
  // (Breiten der Buchstaben in Anteilen der Schriftgröße, wie die fette Arial sie hat)
  const breite = (s) => [...s].reduce((w, z) => w + (/[ iljI.,'/]/.test(z) ? 0.28 : /[ftr()-]/.test(z) ? 0.36 : /[aceskvxyzäéJ]/.test(z) ? 0.56 : /[mwMW]/.test(z) ? 0.89 : /[A-ZÄÖÜ]/.test(z) ? 0.72 : 0.611), 0);
  // (eine Zeichenfläche, die nur mitschreibt, welcher Text wo und in welcher Größe steht – im Bild des Felds, dessen
  // Mittellinie nach rechts zeigt)
  const mal = (d, namen) => {
    const texte = [];
    const ctx = new Proxy({ font: '' }, {
      get: (t, k) => {
        if (k in t) return t[k];
        if (k === 'measureText') return (s) => ({ width: breite(s) * parseFloat(t.font.split(' ')[1]) });
        if (k === 'fillText') return (s, x, y) => texte.push({ s, x, y, px: parseFloat(t.font.split(' ')[1]) });
        if (k === 'createRadialGradient') return () => ({ addColorStop() {} });
        return () => {};
      },
      set: (t, k, v) => ((t[k] = v), true),
    });
    malScheibe(ctx, d, 1, namen);
    return texte;
  };
  let gekuerzt = 0;
  let klein = Infinity;
  for (const d of [120, 146, 180, 216, 324]) {
    for (let n = RAD.felder[0]; n <= RAD.felder[1]; n++) {
      for (let i = 0; i < places.length; i += n) {
        const namen = Array.from({ length: n }, (_, k) => places[(i + k) % places.length].name);
        const texte = mal(d, namen);
        ok(texte.length >= n, `Namen: ${texte.length} Texte auf ${n} Feldern`);
        for (const { s, x, y, px } of texte) {
          const innen = x - breite(s) * px;
          const tief = Math.abs(y) + px * 0.5;
          if (innen < d * 0.085 || tief / innen > Math.tan(TAU / n / 2) || Math.hypot(x, tief) > d * 0.44) ok(false, `Namen: „${s}“ ragt bei ${d} px und ${n} Feldern aus seinem Feld (${px} px)`);
          if (px < 6.5) ok(false, `Namen: „${s}“ steht bei ${d} px und ${n} Feldern in ${px} px – zu klein zum Lesen, dann besser gekürzt`);
          if (s.endsWith('…') && d >= 180) gekuerzt++;
          if (d >= 180) klein = Math.min(klein, px);
        }
      }
    }
  }
  for (const p of places) {
    const zeilen = zweiZeilen(p.name);
    ok(zeilen.join('').replace(/[ -]/g, '') === p.name.replace(/[ -]/g, ''), `Namen: „${p.name}“ verliert beim Teilen Buchstaben (${zeilen.join(' / ')})`);
    ok(p.name.startsWith(radName(p.name)) && !radName(p.name).includes('('), `Namen: „${p.name}“ heißt auf dem Rad „${radName(p.name)}“`);
  }
  ok(gekuerzt === 0, `Namen: ${gekuerzt}× auf Rädern ab 180 px gekürzt`);
  ok(mal(100, places.slice(0, 6).map((p) => p.name)).length === 0, 'Namen: auf einem Rad von 100 px, wo sie nicht mehr zu lesen sind');
  console.log(`  Namen: alle ${places.length} Orte bleiben in ihrem Feld, ab 180 px ungekürzt und mindestens ${klein} px groß`);
}

console.log(`gluecksrad-test: ${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);
