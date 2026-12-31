// Prüfstand: Der Chat weiß auch im nächsten Stream noch, was er schon geschrieben hat (Game.chatLine, save.chatspuren).
// Beim Dauertest wie ein echter Spieler gefunden (29.12.2026, tools/spieler-probe.mjs): Nach der Abrechnung begann der
// zweite Stream, und in zwölf Minuten standen rund 60 Sätze aus dem ersten noch einmal da, bei über 4000 im Vorrat.
//   1. Der Spielstand: Das Gedächtnis übersteht Speichern und Laden, ein älterer oder kaputter Stand bringt keins, es wächst
//      nicht über GELESEN_MAX hinaus, und jeder Satz steht darin einmal.
//   2. chatLine: zuerst, was in keinem der letzten Streams stand, danach das älteste. Im selben Stream bleibt es dabei, dass
//      jeder Satz einmal kommt, bevor sich einer wiederholt.
//   3. Jeder Satz des Chats hat sein eigenes Merkmal: Sonst gilt einer als gesagt, der nie im Chat stand (Codex, 29.12.2026).
//   4. Drei Streams zu zwölf Minuten mit demselben Spielstand: Kaum ein Satz kommt aus dem Stream davor. Gegenprobe: ohne
//      Spielstand viele.
//   5. Dasselbe Zitat mit anderen Worten drumherum (erzaehlt.js; Code-Audit 11 R81-A29, 31.12.2026): Es wartet rund eine
//      halbe Stunde, solange der Vorrat etwas anderes hat, auch vom Vorrat zum Ort und zurück. Keine der Zeilen fällt weg.
//      Auch was Gags und Memes in den Chat schreiben, zählt mit, und die Memes warten ebenso (R83-A51, 31.12.2026).
//   6. Im Geplauder steht jede Geschichte nur einmal (Code-Audit 11 R82-A34, 31.12.2026), und über alle Vorräte hält das
//      Gedächtnis zwei Fassungen auseinander (R83-A51).
//   7. Derselbe Zuschauer schreibt sich immer gleich (Code-Audit 11 R82-A43, 31.12.2026).
//   node tools/chatgedaechtnis-test.mjs
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { CHAT, viewerNameAt } from '../src/data.js';
import { ORT_CHAT } from '../src/data-orte-chat.js';
import { MEME_CHAT } from '../src/data-memes.js';
import { places } from '../src/map/graph.js';
import { untag } from '../src/game/parts/stream.js';
import { ERZAEHLT_RUHE, WORTE, wortfolgen } from '../src/game/erzaehlt.js';
import { kern } from '../src/game/durchsagen.js';
import { DEFAULT_SAVE, GELESEN_MAX, SPUR, parseSave } from '../src/save.js';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  console.log('  FEHLER: ' + msg);
};
const teile = (s) => s.match(new RegExp(`.{${SPUR}}`, 'g')) || [];
const saetze = (n, was = 'im Vorrat') => Array.from({ length: n }, (_, i) => `Satz ${i} ${was}`);

// --- 1. der Spielstand ------------------------------------------------------------------------------------------------
{
  const lade = (chatspuren) => parseSave(JSON.stringify({ ...DEFAULT_SAVE, chatspuren })).chatspuren;
  ok(DEFAULT_SAVE.chatspuren === '' && lade('0abcd1defg') === '0abcd1defg', 'die geschriebenen Zeilen überstehen Speichern und Laden nicht');
  ok([undefined, null, 7, ['0abcd'], {}, '0abcd1', '0abc"', 'ÄÖÜßä'].every((x) => lade(x) === ''), 'ein älterer oder kaputter Spielstand bringt ein kaputtes Gedächtnis');
  const viele = Array.from({ length: GELESEN_MAX + 5 }, (_, i) => i.toString(36).padStart(SPUR, '0'));
  ok(lade(viele.join('')) === viele.slice(5).join(''), 'das geladene Gedächtnis ist zu lang oder behält die ältesten');

  const S = makeStream({ seed: 5 });
  const g = S.game;
  for (const l of saetze(GELESEN_MAX + 300)) g.chatLine([l]);
  g.chatLine(['Satz 1000 im Vorrat']);
  const t = teile(g.save.chatspuren);
  ok(t.length === GELESEN_MAX && new Set(t).size === t.length, `das Gedächtnis hat ${t.length} Einträge, ${new Set(t).size} verschiedene, erwartet ${GELESEN_MAX}`);
  const davor = g.save.chatspuren;
  g.chatLine(['F']);
  ok(g.save.chatspuren === davor, 'ein kurzer Ruf steht im Gedächtnis: Er dürfte dann nicht mehr so oft kommen, wie er im Vorrat steht');
  g.chatLine(['Satz 2000 im Vorrat']);
  ok(g.save.chatspuren.length === davor.length && g.save.chatspuren !== davor && davor.includes(g.save.chatspuren.slice(-SPUR)), 'ein Satz, der noch einmal kommt, rückt nicht ans Ende');
}

// --- 2. chatLine ------------------------------------------------------------------------------------------------------
{
  for (let seed = 1; seed <= 40; seed++) {
    const erst = makeStream({ seed }).game;
    const pool = saetze(20);
    // im ersten Stream stehen zwölf der zwanzig im Chat, in dieser Reihenfolge
    const gelesen = pool.slice(0, 12);
    for (const l of gelesen) erst.chatLine([l]);
    const g = makeStream({ seed: seed + 100, gelesen: erst.save.chatspuren }).game;
    const kam = Array.from({ length: 20 }, () => g.chatLine(pool));
    ok(kam.slice(0, 8).every((l) => !gelesen.includes(l)), `Keim ${seed}: Im nächsten Stream kam ein Satz aus dem letzten, obwohl ${20 - 12} andere noch nicht dran waren`);
    ok(new Set(kam).size === 20, `Keim ${seed}: In den ersten 20 Zeilen aus einem Vorrat von 20 kamen nur ${new Set(kam).size} verschiedene Sätze`);
    // danach kommt das älteste zuerst: der neunte Satz aus den ältesten 40 % der zwölf
    ok(gelesen.indexOf(kam[8]) >= 0 && gelesen.indexOf(kam[8]) < 5, `Keim ${seed}: Nach den frischen Sätzen kam „${kam[8]}“, der jüngste ist Satz 11`);
  }
  // … und der Chat zieht dafür nicht öfter: Sonst schriebe er mit und ohne Gedächtnis an anderer Stelle weiter
  const wuerfe = (gelesen) => {
    const g = makeStream({ seed: 9, gelesen }).game;
    let n = 0;
    g.chatRnd = () => (n++, 0.5);
    for (let i = 0; i < 30; i++) g.chatLine(saetze(12));
    return n;
  };
  const voll = makeStream({ seed: 9 }).game;
  for (const l of saetze(12)) voll.chatLine([l]);
  ok(wuerfe(null) === wuerfe(voll.save.chatspuren), 'mit Gedächtnis würfelt der Chat anders oft als ohne');
}

// --- 3. die Merkmale --------------------------------------------------------------------------------------------------
{
  const alle = new Set();
  const sammle = (x) => {
    if (typeof x === 'string') alle.add(untag(x));
    else if (x && typeof x === 'object') Object.values(x).forEach(sammle);
  };
  sammle(CHAT);
  const g = makeStream({ seed: 7 }).game;
  const wem = new Map();
  for (const l of [...alle].filter((x) => x.length > 3)) {
    const davor = g.save.chatspuren;
    g.chatLine([l]);
    if (g.save.chatspuren === davor) continue;
    const m = g.save.chatspuren.slice(-SPUR);
    ok(!wem.has(m), `„${l}“ und „${wem.get(m)}“ haben dasselbe Merkmal ${m}: SPUR ein Zeichen länger machen`);
    wem.set(m, l);
  }
  ok(wem.size > 4000, `nur ${wem.size} Sätze mit Merkmal, prüft der Abschnitt noch?`);

  // … am Beispiel: Alle Sätze eines Vorrats bis auf einen standen im Chat, dazu einer, der mit vier Zeichen das Merkmal des
  // fehlenden hatte. Im nächsten Stream kommt trotzdem zuerst der fehlende
  const [fehlt, doppelt] = ['Partypeople, bietet mal! ⏳', CHAT.alter100.map(untag).find((l) => l.includes('Ein Alter oder ein Malta'))];
  const vorrat = CHAT.fensterBald.map(untag);
  ok(vorrat.includes(fehlt) && doppelt, 'die beiden Sätze des Beispiels stehen nicht mehr im Chat: andere nehmen');
  const erst = makeStream({ seed: 321 }).game;
  for (const l of vorrat) if (l !== fehlt) erst.chatLine([l]);
  if (doppelt) erst.chatLine([doppelt]);
  for (let seed = 1; seed <= 20; seed++) {
    const kam = makeStream({ seed, gelesen: erst.save.chatspuren }).game.chatLine(vorrat);
    ok(kam === fehlt, `Keim ${seed}: Statt des einzigen neuen Satzes kam „${kam}“`);
  }
}

// --- 4. drei Streams --------------------------------------------------------------------------------------------------
{
  /** Drei Streams nacheinander; Ergebnis: je Stream ab dem zweiten der Anteil seiner Sätze, die schon im Stream davor kamen. */
  const lauf = (merken) => {
    let gelesen = null;
    let davor = new Set();
    const anteile = [];
    for (let s = 0; s < 3; s++) {
      const S = makeStream({ seed: s * 7 + 1, live: true, gelesen, driver: [DRIVERS.zuegig, DRIVERS.mittel, DRIVERS.gemuetlich][s] });
      const g = S.game;
      const kam = [];
      const zeile = g.chatLine.bind(g);
      g.chatLine = (pool, ruhe) => {
        const l = zeile(pool, ruhe);
        if (l.length > 3) kam.push(l);
        return l;
      };
      S.step(12 * 60);
      if (merken) gelesen = parseSave(JSON.stringify({ ...DEFAULT_SAVE, chatspuren: g.save.chatspuren })).chatspuren;
      ok(kam.length > 250, `Stream ${s + 1}: nur ${kam.length} Sätze aus den Vorräten, prüft der Abschnitt noch?`);
      if (s) anteile.push(kam.filter((l) => davor.has(l)).length / kam.length);
      davor = new Set(kam);
    }
    return anteile;
  };
  const mit = lauf(true);
  const ohne = lauf(false);
  const pz = (a) => a.map((x) => `${(100 * x).toFixed(1)} %`).join(' und ');
  // (gemessen am 29.12.2026: mit 1,9 und 0,2 %, ohne 26,3 und 15,5 %)
  ok(mit.every((x) => x < 0.06), `Aus dem Stream davor kamen ${pz(mit)} der Sätze`);
  ok(ohne.some((x) => x > 0.1), `Gegenprobe: Ohne Spielstand kamen nur ${pz(ohne)} der Sätze aus dem Stream davor, prüft der Abschnitt noch?`);
  console.log(`Drei Streams zu zwölf Minuten: ${pz(mit)} der Sätze standen schon im Stream davor, ohne Gedächtnis ${pz(ohne)}`);
}

// --- 5. dasselbe Zitat mit anderen Worten drumherum ---------------------------------------------------------------------
{
  const gemeinsam = (a, b) => {
    const A = new Set(wortfolgen(a));
    return wortfolgen(b).filter((f) => A.has(f)).length;
  };
  const [kurz, lang] = ['Abo! 2015 klang das so: „Jetzt habe ich wieder drei Abonnenten mehr“ 📈', 'Abo! „JETZT habe ich wieder drei Abonnenten mehr, und ich glaube …“ 🥳'];
  ok(gemeinsam(kurz, lang) === 3, `zwei Fassungen eines Zitats haben ${gemeinsam(kurz, lang)} Folgen von ${WORTE} Wörtern gemeinsam statt 3`);
  ok(wortfolgen('Das sind hier fünf Wörter').length === 1 && !wortfolgen('Nur vier kurze Wörter').length, `Folgen beginnen nicht bei ${WORTE} Wörtern`);
  ok(!wortfolgen('Wir fahren jetzt nach {ort} und dann nach Hause').length, 'eine Folge reicht über eine Lücke');

  // aus einem Vorrat von zwölf: Von zwei Fassungen kommt eine erst, wenn sonst nichts mehr da ist. Dann kommt sie aber
  const andere = Array.from({ length: 10 }, (_, i) => `Das hier ist eine Nummer${i} und sonst Nichts${i}`);
  for (let seed = 1; seed <= 40; seed++) {
    const g = makeStream({ seed }).game;
    const vorrat = [kurz, ...andere.slice(0, 5), lang, ...andere.slice(5)];
    const kam = [];
    for (let i = 0; i < 12; i++) {
      kam.push(g.chatLine(vorrat));
      g.chat(kam.at(-1));
    }
    ok(new Set(kam).size === 12, `Keim ${seed}: aus zwölf Sätzen kamen nur ${new Set(kam).size} verschiedene`);
    ok([kurz, lang].includes(kam[11]), `Keim ${seed}: Beide Fassungen kamen, obwohl der Vorrat noch etwas anderes hatte (Platz ${kam.indexOf(kurz) + 1} und ${kam.indexOf(lang) + 1})`);
    // … und eine Weile später stört die eine die andere nicht mehr
    g.chatWann = new Map();
    g.chatNr += ERZAEHLT_RUHE;
    g.chat('Ein anderer Satz, damit das Alte wegfällt');
    ok(!g.erzaehlt.schon(kurz, g.chatNr) && g.erzaehlt.wann.size < 10, `Keim ${seed}: nach ${ERZAEHLT_RUHE} Zeilen gilt das Zitat noch als eben erzählt`);
  }

  // vom Vorrat zum Ort und zurück: jede Zeile über einen Ort, die ein Stück mit einer aus dem Vorrat gemeinsam hat
  const vorrat = [...new Set(Object.values(CHAT).filter(Array.isArray).flat().filter((l) => typeof l === 'string').map(untag))];
  const bei = new Map();
  for (const l of vorrat) for (const f of wortfolgen(l)) bei.set(f, l);
  const g = makeStream({ seed: 11 }).game;
  const imOrt = (key) => {
    const place = places.findIndex((p) => p.key === key);
    const section = { kind: 'stadt', place, s0: 0, s1: 1200, spotS: 700 };
    g.navi.target = null;
    g.world.trip = () => ({ section, s: 100, country: places[place].cc });
    g.world.town = () => ({ plan: { place: places[place] } });
    g.ortReset();
  };
  /** Alles, was dem Chat dort noch einfällt. */
  const erzaehle = (key) => {
    const gesagt = [];
    for (let i = 0; i < 400 && gesagt.length < ORT_CHAT[key].length; i++) {
      g.t += 100;
      const l = g.ortChat();
      if (l) gesagt.push(l);
    }
    return gesagt;
  };
  g.ds.erzaehlt = () => false;
  let paare = 0;
  for (const [key, zeilen] of Object.entries(ORT_CHAT)) for (const z of zeilen.map(untag)) {
    const topf = wortfolgen(z).map((f) => bei.get(f)).find(Boolean);
    if (!topf) continue;
    paare++;
    imOrt(key);
    g.chat(topf);
    ok(!erzaehle(key).includes(z), `${key}: „${z}“ kommt gleich nach „${topf}“`);
    imOrt(key);
    g.chat(z);
    g.chatWann = new Map();
    ok(g.chatLine([topf, 'Etwas ganz anderes']) !== topf, `„${topf}“ kommt gleich nach „${z}“ (${key})`);
  }
  ok(paare >= 15, `nur ${paare} Zeilen über einen Ort mit einem Zitat aus dem Vorrat, prüft der Abschnitt noch?`);

  // vom Vorrat zu den Memes und zurück (Code-Audit 11 R83-A51, 31.12.2026, beim Mitlesen eines Abends in Finnland: „Das
  // Sprachstudio hört man! Neujahr 2022 fiel Adam in San Francisco der Kopfhörer in einen Gully“ und sechs Minuten später
  // „Kopfhörer festhalten! In San Francisco ist Adam einer in den Gulli gefallen“. Die zweite Zeile ist ein Meme: Die
  // Memes schrieben am Gedächtnis vorbei und fragten es nicht)
  g.fits = () => true;
  let memes = 0;
  for (const z of MEME_CHAT.map(untag)) {
    const topf = wortfolgen(z).map((f) => bei.get(f)).find(Boolean);
    if (!topf) continue;
    memes++;
    g.ortReset();
    ok(g.memes.fresh([z], new Set()) === z, `„${z}“ kommt gar nicht, auch wenn vorher nichts dergleichen im Chat stand`);
    g.chat(topf);
    ok(!g.memes.fresh([z], new Set()), `„${z}“ kommt gleich nach „${topf}“`);
    g.ortReset();
    g.memes.say(z);
    g.chatWann = new Map();
    ok(g.chatLine([topf, 'Etwas ganz anderes']) !== topf, `„${topf}“ kommt gleich nach „${z}“ (Meme)`);
  }
  ok(memes >= 4, `nur ${memes} Memes mit einem Satz aus dem Vorrat, prüft der Abschnitt noch?`);

  // … und jeder Gag, der selbst in den Chat schreibt, sagt dem Gedächtnis Bescheid
  g.later = (t, fn) => fn();
  const { modell } = g.gags;
  Object.assign(modell, { fahrt: {}, abschnitt: () => modell.fahrt.sec, bis: () => 50 });
  const wege = {
    Memes: (l) => g.memes.say(l), Gags: (l) => g.gags.say(l), Großfamilie: (l) => g.gags.famila.sage(l, 'Probe'),
    Schilderjagd: (l) => g.gags.jagd.sage(l, 'Probe'), Modellstadt: (l) => modell.spaeter({ weg: [100, 10] }, l, 'Probe'),
  };
  for (const [wer, schreibt] of Object.entries(wege)) {
    const satz = `Hier schreibt einer für ${wer} etwas ganz Neues`;
    const chat = [];
    const { ui } = g;
    g.ui = { ...ui, chat: (m) => chat.push(m.text) };
    schreibt(satz);
    g.ui = ui;
    ok(chat.join() === satz && g.erzaehlt.schon(satz, g.chatNr), `${wer}: „${satz}“ ${chat.length ? 'steht im Chat, aber nicht im Gedächtnis' : 'steht nicht im Chat, prüft der Abschnitt noch?'}`);
  }
  console.log(`Memes: ${memes} teilen einen Satz mit dem Vorrat, keins kommt gleich nach ihm`);

  // im Stream: Wie oft fällt ein Zitat binnen ERZAEHLT_RUHE Zeilen in einer anderen Fassung noch einmal? Gegenprobe: ohne
  // das Gedächtnis dafür (gemessen am 31.12.2026, auch gerüttelt: 0- bis 2-mal, ohne 14- bis 19-mal)
  const doppelt = (mit) => {
    let n = 0;
    for (const seed of [21, 22]) {
      const S = makeStream({ seed, live: true, driver: DRIVERS.zuegig, endless: true });
      const G = S.game;
      if (!mit) G.erzaehlt.schon = () => false;
      const zuletzt = new Map();
      for (const name of ['chatLine', 'ortChat']) {
        const echt = G[name].bind(G);
        G[name] = (...a) => {
          const l = echt(...a);
          const zitate = [...l.matchAll(/„([^“]+)“/g)].flatMap(([, z]) => wortfolgen(z));
          if (zitate.some((f) => zuletzt.has(f) && zuletzt.get(f)[0] !== l && G.chatNr - zuletzt.get(f)[1] < ERZAEHLT_RUHE)) n++;
          for (const f of zitate) zuletzt.set(f, [l, G.chatNr]);
          return l;
        };
      }
      S.step(40 * 60);
    }
    return n;
  };
  const [mit, ohne] = [doppelt(true), doppelt(false)];
  console.log(`Dasselbe Zitat mit anderen Worten drumherum: in zwei Streams zu 40 Minuten ${mit}-mal binnen einer halben Stunde, ohne Gedächtnis dafür ${ohne}-mal · ${paare} Zeilen über einen Ort teilen ein Zitat mit dem übrigen Vorrat`);
  ok(mit <= 4, `In zwei Streams fiel ${mit}-mal dasselbe Zitat noch einmal, mit anderen Worten drumherum`);
  ok(ohne > 8, `Gegenprobe: Ohne das Gedächtnis dafür fiel nur ${ohne}-mal ein Zitat noch einmal, prüft der Abschnitt noch?`);
}

// --- 6. im Geplauder jede Geschichte nur einmal -----------------------------------------------------------------------
// (Code-Audit 11 R82-A34, 31.12.2026, beim Mitlesen eines Streams am Gardasee: „Keks-Logik: zweite Packung auf, dann wirkt
// die erste nur ‚angebrochen‘“ und 41 Sekunden später „Adam-Logik: zweite Packung aufmachen, dann sieht keiner, dass eine
// leer ist“. Beides ist derselbe Satz von Adam vom 02.02.2025. Fünf Wörter hintereinander haben die Zeilen nicht gemeinsam,
// das Gedächtnis aus Abschnitt 5 hielt also keine zurück.)
{
  // zwei Zeilen teilen SELTEN Wörter, die höchstens RAR Zeilen haben, und das ist ein Gutteil der kürzeren
  const SELTEN = 3;
  const RAR = 14;
  const TEIL = 0.4;
  // gelesen: Sie klingen ähnlich, erzählen aber zweierlei (von beiden Zeilen ein Stück)
  const ZWEIERLEI = [
    ['Adams Postfach 2017', 'Adam redet mit sich selbst?'],
    ['Ungewöhnlichster Ort gewinnt', 'Umfrage: '],
    ['diesen konstruktiven Beitrag', 'diesen konstruktiven Vorschlag'],
    ['diesen konstruktiven Beitrag', 'diesen wertvollen Chat-Kommentar'],
    ['diesen konstruktiven Vorschlag', 'diesen wertvollen Chat-Kommentar'],
    ['Durchsage auf Polnisch', 'Akzent mit ein bisschen Polnisch'],
    ['dass die Luft steht', 'Schnee gelb färben'],
    // … und außerhalb des Geplauders: ein eigener Gruß, zwei Zitate, zwei Witze über dasselbe, zwei Städte
    ['Wie damals auf dem Times Square', 'Adam 2024 am Times Square'],
    ['SIM-Karten-Nadeln hat Adam', 'gehört ein SIM-Karten-Öffner'],
    ['Beim Salat will Scarbex nur', 'Croutons für Scarbex'],
    ['Adam-Regel beim Schere-Stein-Papier', 'Schere, Stein, Papier, Brunnen und Trompete'],
    ['Rollstuhl-Holger abgeholt', 'Rollstuhl-Holger wartet bestimmt'],
    ['nach dem Fischbrötchen-Preis fragen', 'nicht zum Innsbruck-Preis'],
  ];
  const aehnlich = (zeilen) => {
    const Z = zeilen.map((l) => [untag(l), kern(untag(l), '')]);
    const wieoft = new Map();
    for (const [, k] of Z) for (const w of k) wieoft.set(w, (wieoft.get(w) || 0) + 1);
    const aus = [];
    Z.forEach(([a, ka], i) => {
      for (const [b, kb] of Z.slice(i + 1)) {
        const gemein = [...ka].filter((w) => kb.has(w) && wieoft.get(w) <= RAR);
        if (gemein.length < SELTEN || gemein.length < TEIL * Math.min(ka.size, kb.size)) continue;
        if (!ZWEIERLEI.some(([x, y]) => (a.includes(x) && b.includes(y)) || (a.includes(y) && b.includes(x)))) aus.push([a, b]);
      }
    });
    return aus;
  };
  const geplauder = [...CHAT.ambient, ...CHAT.meme, ...CHAT.cheerful, ...CHAT.restless];
  for (const [a, b] of aehnlich(geplauder)) ok(false, `Zwei Zeilen im Geplauder erzählen dieselbe Geschichte (oder doch zweierlei? Dann in ZWEIERLEI): „${a}“ · „${b}“`);
  const probe = aehnlich([...geplauder, 'Keks-Logik: zweite Packung auf, dann wirkt die erste nur „angebrochen“ 🍪']);
  ok(probe.length === 1, `Gegenprobe: Mit der zweiten Zeile über die Kekspackung findet der Abschnitt ${probe.length} Paare statt einem`);
  console.log(`Geplauder: ${geplauder.length} Zeilen, keine zwei erzählen dieselbe Geschichte in anderen Worten`);

  // … und über alle Vorräte samt den Memes: Dieselbe Geschichte darf zu zwei Anlässen passen, dann hat sie aber ein Stück
  // Satz gemeinsam, an dem das Gedächtnis sie erkennt (Abschnitt 5). (R83-A51, 31.12.2026: Fünf Paare hatten keins, drei
  // davon findet dieser Abschnitt)
  const alle = [...new Set([...Object.values(CHAT).filter(Array.isArray).flat().filter((l) => typeof l === 'string'), ...MEME_CHAT].map(untag))];
  const haelt = ([a, b]) => {
    const A = new Set(wortfolgen(a));
    return wortfolgen(b).some((f) => A.has(f));
  };
  for (const [a, b] of aehnlich(alle).filter((p) => !haelt(p))) ok(false, `Zwei Zeilen erzählen dieselbe Geschichte, und das Gedächtnis erkennt sie nicht (${WORTE} gleiche Wörter hintereinander fehlen): „${a}“ · „${b}“`);
  const zweite = aehnlich([...alle, 'Von Adams Kopfhörern liegt einer in San Francisco im Gully 🎧']).filter((p) => !haelt(p));
  ok(zweite.length >= 1, 'Gegenprobe: Eine dritte Zeile über den Kopfhörer im Gully fällt nicht auf');
  console.log(`Alle Vorräte: ${alle.length} Zeilen, jede zweite Fassung einer Geschichte erkennt das Gedächtnis`);
}

// --- 7. derselbe Zuschauer schreibt sich immer gleich ------------------------------------------------------------------
// (Code-Audit 11 R82-A43, 31.12.2026, beim Mitlesen eines Abends in den Alpen: „Mettbrötchen“ schrieb nach 762 Sekunden,
// „mettbrötchen“ nach 774, „nudel_nele“ nach 173 und „NudelNele“ nach 189. Groß und klein ist auf Twitch derselbe Mensch.
// Rund zwanzig Namen je Stream standen in zwei Schreibweisen da. Und „immerdabei_seit_2017“ bekam manchmal noch eine Zahl.)
{
  const wie = new Map();
  let klein = 0;
  for (let n = 0; n < 60_000; n++) {
    const name = viewerNameAt(n);
    // (mit Zahl oder Punkt sind es zwei: „Leon98“ und „leon_98“, „OlafQ“ und „olaf.q“)
    const wer = /[\d.]/.test(name) ? name.toLowerCase() : name.toLowerCase().replace(/_/g, '');
    if (!wie.has(wer)) wie.set(wer, new Set());
    wie.get(wer).add(name);
    if (name === name.toLowerCase()) klein++;
  }
  const zwei = [...wie.values()].filter((s) => s.size > 1).map((s) => [...s].join(' und '));
  ok(!zwei.length, `${zwei.length} Zuschauer schreiben sich mal so, mal so: ${zwei.slice(0, 4).join(', ')}`);
  const doppelt = [...wie.keys()].filter((n) => /(_2017|_a7)\d/.test(n));
  ok(!doppelt.length, `Zahl an Zahl: ${doppelt.slice(0, 4).join(', ')}`);
  ok(klein > 10_000 && klein < 40_000 && wie.size > 10_000, `${klein} von 60000 Namen sind klein geschrieben, ${wie.size} verschiedene – prüft der Abschnitt noch?`);
  console.log(`Namen: ${wie.size} Zuschauer, jeder schreibt sich immer gleich`);
}

console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);
console.log('Gedächtnis des Chats über mehrere Streams: in Ordnung');
