// Fundstücke aus dem Wissensarchiv: was in der Mysterybox, im Paket und in der Scambetrugstüte steckt, was Mini Adam aus
// Mitleid kauft und was er durchs Megafon ruft (src/data-funde.js, src/game/gags.js): node tools/fundstuecke-test.mjs
//   1. Belege: Jedes Fundstück hat eine Quelle, und sie steht im Archiv (lib/quellen.mjs). plan/FUNDSTUECKE.md passt dazu.
//   2. Texte: nichts doppelt, kurz genug für den Chat, im richtigen Fall („einen Kakao“ kauft er, „ein Kaktus“ liegt in
//      der Box), Anführungszeichen paarweise, der Preis von damals passt zum Laden.
//   3. Im Spiel: Jedes kommt einmal dran, bevor sich eines wiederholt, nie zweimal hintereinander, in jedem Laden für
//      sich. Danach sagt jemand etwas zu genau diesem Ding, nie zu einem anderen. Bezahlt wird der Preis von damals.
//      Am Weihnachtsmarkt vor Ort gelten Adams damalige Einkäufe. Am Laden an der Parklücke stehen sie mit zur Wahl.
//      Was nur zu einem bestimmten Ort gehört, darf in keinem anderen Laden auftauchen.
//   4. Zufall: Derselbe Keim, dieselbe Reihenfolge, und keine Zahl aus Math.random.
import { readFileSync } from 'node:fs';
import { anlaesse, quellenFehler } from './lib/quellen.mjs';
import { DATEI, LISTEN, tabelle } from './lib/fundstuecke-liste.mjs';
import { BRUNNEN_MEGAFON, GAGS, MEGAFON_WUENSCHE } from '../src/data.js';
import * as daten from '../src/data-funde.js';
import { LADEN_ARTEN, LADEN_ORTE, LADEN_SZENE, ladenDinge } from '../src/data-platzladen.js';
import { MARKT_CHAT, MARKT_CHAT_ALLE, MARKT_KAUF, MARKT_ORTE, MARKT_SZENE } from '../src/data-weihnachtsmarkt.js';
import { MITLEID, MYSTERY, PAKET, StreamGags } from '../src/game/gags.js';
import { places } from '../src/map/graph.js';
import { fmtCent } from '../src/util.js';
import { zufallKeim } from '../src/zufall.js';
import { stelleTag } from '../src/game/festzeit.js';

const { MYSTERYBOX, BOX_DANACH, WITZE, PAKET_INHALT, LAEDEN, EINKAEUFE, SCAMTUETE, SCAM_DAVOR, SCAM_DANACH, MEGAFON } = daten;

let fails = 0;
let checks = 0;
const ok = (c, text) => {
  checks++;
  if (!c) {
    fails++;
    if (fails <= 40) console.error('  ✗ ' + text);
  }
};
const zeichen = (t) => [...t].length;
/** Die kleinen Läden, die auch als Haus an der Straße stehen (die anderen gibt es nur an der Parklücke). */
const BAUKASTEN = Object.keys(LAEDEN).filter((l) => l.startsWith('shop'));

// --- 1. Belege ----------------------------------------------------------------------------------------------------
{
  const warum = anlaesse(DATEI);
  ok(Object.entries(daten).filter(([, v]) => Array.isArray(v)).every(([n]) => LISTEN.some(([l]) => l === n)), 'eine Liste fehlt in tools/lib/fundstuecke-liste.mjs LISTEN');
  for (const [name] of LISTEN) {
    ok(warum[name]?.length === daten[name].length, `${name}: ${warum[name]?.length} Zeilen im Quelltext, ${daten[name].length} Einträge (je Eintrag eine Zeile)`);
    for (const e of daten[name]) {
      const fehler = quellenFehler(e.q);
      ok(!fehler.length, `${name} „${e.t}“: ${fehler.join(', ')}`);
    }
  }
  ok(readFileSync(new URL('../plan/FUNDSTUECKE.md', import.meta.url), 'utf8') === tabelle(), 'plan/FUNDSTUECKE.md passt nicht zu den Fundstücken: node tools/aufschriften-liste.mjs');
}

// --- 2. Texte -----------------------------------------------------------------------------------------------------
{
  const doppelt = (l) => l.filter((t, i) => l.indexOf(t) !== i);
  for (const [name] of LISTEN) {
    const texte = daten[name].map((e) => `${e.laden ?? ''} ${e.t.toLowerCase()}`);
    ok(!doppelt(texte).length, `${name}: doppelt ${doppelt(texte)}`);
  }
  // was der Chat dazu sagt, gehört zu einem einzigen Fundstück
  const szenen = [...Object.values(MARKT_SZENE), ...Object.values(LADEN_SZENE)];
  const dazu = [...MYSTERYBOX, ...PAKET_INHALT, ...EINKAEUFE, ...SCAMTUETE, ...szenen].filter((e) => e.c).map((e) => e.c);
  const allgemein = [...GAGS.mystery.danach, ...GAGS.mystery.chat, ...GAGS.paket.jubel, ...['vor', 'ruf', 'chat', 'laden'].flatMap((k) => GAGS.mitleid[k]), ...MARKT_KAUF, ...Object.values(MARKT_CHAT).flat(), ...MARKT_CHAT_ALLE, ...SCAM_DAVOR.map((e) => e.t), ...SCAM_DANACH.map((e) => e.t)];
  ok(dazu.length > 80 && !doppelt([...dazu, ...allgemein]).length, `eine Zeile steht zweimal: ${doppelt([...dazu, ...allgemein])}`);
  for (const t of [...LISTEN.flatMap(([n]) => daten[n].map((e) => e.t)), ...dazu]) {
    ok(t === t.trim() && !/ {2}|"/.test(t) && (t.match(/„/g) ?? []).length === (t.match(/“/g) ?? []).length && (t.match(/»/g) ?? []).length === (t.match(/«/g) ?? []).length, `„${t}“: Leerzeichen oder Anführungszeichen`);
    // (mit dem Namen davor vier Zeilen im Chat)
    ok(zeichen(t) <= 105, `„${t}“ ist mit ${zeichen(t)} Zeichen zu lang für den Chat`);
  }
  // Verstehen muss es auch, wer den Stream nicht kennt (der Eigentümer, 27.12.2026: „Warum ist ein Krimi ein Brillenersatz?“): Diese
  // Wörter kennen nur Fans. Steht eines in einer Szene oder im Chat dazu, steht in derselben Szene auch, was gemeint ist
  const ERKLAERT = {
    Brillenersatz: /statt Brille/, Matschbrötchen: /Schaumküsse/, 'falsche Bude|richtige Bude': /Pommes schon bestellt/, 'Frosch“': /grün/, Bonscher: /Bonbon/, 'von der Kaktus': /Messe/, 'In Reihen': /Sinsheim/,
    Baumgetränk: /Schredder/, 'falschen Herzes': /Lebkuchenherz/, 'bei jedem Zehner voll': /2 €|rundet/, 'null Euro': /Schein/,
  };
  const erzaehlt = [
    ...EINKAEUFE.map((e) => [e.t, e, (e.laden === 'weihnachtsmarkt' ? MARKT_SZENE : LADEN_SZENE)[e.t]]).filter(([, , s]) => s).map(([t, e, s]) => [t, ...s.rede.map(([, text]) => text), s.dazu, s.c ?? e.c]),
    ...SCAMTUETE.map((e) => [e.t, e.satz, e.c]), ...[...daten.MITLEID_CHAT, ...daten.MITLEID_GEGEN, ...daten.MITLEID_FUER, ...SCAM_DAVOR, ...SCAM_DANACH].map((e) => [e.t]), ...MARKT_KAUF.map((t) => [t]),
  ].map((worte) => worte.join(' · '));
  for (const [wort, sinn] of Object.entries(ERKLAERT)) {
    const da = erzaehlt.filter((t) => new RegExp(wort).test(t));
    ok(da.every((t) => sinn.test(t)), `„${wort}“ versteht nur, wer den Stream kennt: ${da.filter((t) => !sinn.test(t))}`);
  }
  // Was er sagt, wenn er seinen Einkauf in die Kamera hält, versteht man allein: Das Gespräch am Tresen ist da vorbei (der
  // Eigentümer, 28.12.2026, zu „Ich dachte, das wäre genau andersrum“: „Ich versteh den Spruch ohne Kontext nicht“). Daran erkennt
  // man, dass ein Satz antwortet, vergleicht oder erst noch bestellt. Alles andere hört nur, wer ihn einzeln liest.
  // Ein Auszug beginnt mit „… “, auch dann zählt sein erstes Wort (gefunden von Codex)
  const HAENGT = /^(?:… )?(Ja|Nein|Nee|Ach|Ah|Okay, (dann|kein)|Aber|Doch|Genau)\b|\b(anders?(he)?rum|umgekehrt|in Wirklichkeit)\b|\bdann (nehme|nehmen|machen|würde)\b|\b(hübsch|schön|bess|teur|günstig|größ|klein)er(?!\w)(?!.*\bals\b)[^ ]*$/i;
  for (const t of ['Ich dachte, das wäre genau andersrum.', 'Ach so, das heißt der Kinderpunsch.', 'Okay, dann nehmen wir den.', 'Ich finde den Elch halt hübscher.', 'Ja, das weiß ich gar nicht, ehrlich gesagt.', '… Ach so, das heißt der Kinderpunsch.']) ok(HAENGT.test(t), `„${t}“ fällt nicht auf`);
  for (const t of [...szenen.map((s) => s.dazu), ...SCAMTUETE.map((e) => e.satz)]) ok(!HAENGT.test(t), `„${t}“ versteht nur, wer das Gespräch davor gehört hat`);
  // „Drin: ein Kaktus“, aber „Mitleidskauf im Café: einen Kakao“
  for (const e of [...MYSTERYBOX, ...PAKET_INHALT, ...SCAMTUETE]) ok(!/^(einen|den) /.test(e.t), `„Drin: ${e.t}“`);
  for (const e of EINKAEUFE) {
    ok(!/^(ein|der) (?!Stück )(\S+ )?\S*(kuchen|boden|topf|kaktus|hund|flummi|kakao|apfel|stern|punsch|halter|elch|mann|crêpe)$/i.test(e.t), `„Mitleidskauf …: ${e.t}“`);
    ok(LAEDEN[e.laden], `„${e.t}“: Den Laden ${e.laden} gibt es nicht`);
    // (auf dem Weihnachtsmarkt ist belegt, was es kostete, bis zum Elch für 15 €)
    ok(e.preis === undefined || (e.preis > 0 && e.preis <= (e.ort ? 15 : LAEDEN[e.laden][1][1]) && Math.abs(e.preis * 100 - Math.round(e.preis * 100)) < 1e-9), `„${e.t}“ kostet ${e.preis} €`);
    if (e.laden === 'weihnachtsmarkt') ok(MARKT_ORTE[e.ort], `„${e.t}“: In ${e.ort} war Adam auf keinem Weihnachtsmarkt`);
    // (sonst heißt ort: nur dort. Dann steht dieser Laden auch dort an der Parklücke, und bietet diesen Artikel an)
    else ok(!e.ort || (LADEN_ORTE[e.ort]?.laden === e.laden && LADEN_ORTE[e.ort].t.includes(e.t)), `„${e.t}“: An der Parklücke in ${e.ort} gibt es das nicht`);
  }
  for (const [laden, [wo, [lo, hi]]] of Object.entries(LAEDEN)) {
    // Auf dem Weihnachtsmarkt kann das ganze Sortiment ortsgebunden sein.
    const n = EINKAEUFE.filter((e) => e.laden === laden && (laden === 'weihnachtsmarkt' || !e.ort)).length;
    ok(n >= (BAUKASTEN.includes(laden) ? 3 : 1) && lo > 0 && hi > lo && /^(im|in|am|an|beim|bei) /.test(wo), `${laden}: ${n} Dinge ${wo} für ${lo} bis ${hi} €`);
  }
  ok(SCAMTUETE.length >= 12, `in den Scambetrugstüten sind nur ${SCAMTUETE.length} verschiedene Dinge`);
  ok(MYSTERYBOX.filter((e) => e.art === 'witz').length === 1 && WITZE.length >= 5, 'in der Mysterybox liegt kein Flachwitz (oder es gibt keine)');
  ok(MEGAFON_WUENSCHE.length === MEGAFON.length && BRUNNEN_MEGAFON.some((t) => t === 'Wir sind erfolgreich in {ort} angekommen!'), 'das Megafon ruft etwas anderes');
}

// --- 3. Im Spiel --------------------------------------------------------------------------------------------------
/** Ein Spiel nur für die Gags: eine Ortsdurchfahrt mit je einem Laden rechts, Uhr, Chat, Kasse und Hinweise. */
function spiel(laden = null, place = 165) {
  const wartet = [];
  const ort = { kind: 'stadt', place, s0: 0, s1: 800 };
  const plan = { items: [{ name: laden, x: MITLEID.side + 4, z: -200 }] };
  const g = {
    t: 0, viewers: 1000, money: 100, breakdown: {}, tv: null, charging: null, automat: null, halt: null,
    chat: [], hinweise: [], navi: { target: null, stopping: null }, eco: { cheer() {} },
    player: { s: 200, speed: 0, kmh: 0 }, audio: { kasse() {}, pling() {} }, fits: () => true,
    later: (s, f) => wartet.push({ t: g.t + s, f }),
    ui: {
      chat: (m) => g.chat.push({ ...m, t: g.t }),
      money() {},
      toast: (text, art, key, teile) => void g.hinweise.push({ t: g.t, text, key, teile }),
    },
    world: { gate: null, stopping: () => false, trip: () => ({ section: ort }), town: () => (laden ? { plan } : null) },
    step(dt) {
      g.t += dt;
      g.gags.update(dt);
      for (let i = 0; i < wartet.length; i++) if (wartet[i].t <= g.t) wartet.splice(i--, 1)[0].f();
    },
  };
  g.gags = new StreamGags(g);
  g.gags.reset(7);
  // nur, was hier geprüft wird
  Object.assign(g.gags, { gateT: Infinity, codeT: Infinity, glotzT: Infinity, geoT: Infinity, boxT: Infinity });
  g.gags.verein.due = Infinity;
  g.gags.paket.due = Infinity;
  return g;
}

/** Drei Runden einer Liste: jede vollständig, nie zweimal dasselbe hintereinander. */
function runden(was, liste, kam) {
  for (let i = 0; i < kam.length; i += liste.length) {
    const runde = kam.slice(i, i + liste.length);
    ok(new Set(runde).size === liste.length && runde.every((t) => liste.some((e) => e.t === t)), `${was}, Runde ${i / liste.length + 1}: ${new Set(runde).size} von ${liste.length} verschieden`);
  }
  // (aus Bludenz kennt er nur die Zimtsterne: Wo es nur eines gibt, kommt immer dieses)
  ok(kam.length === 3 * liste.length && (liste.length === 1 || kam.every((t, i) => t !== kam[i - 1])), `${was}: zweimal dasselbe hintereinander`);
}

/** Was der Chat nach dem Fundstück e sagte (zeilen, in ihrer Reihenfolge, soll Stück): zuerst etwas dazu, nie etwas zu einem anderen. */
function passt(was, e, zeilen, liste, allgemein, soll = [1, 2]) {
  const fremd = zeilen.filter((t) => t !== e.c && liste.some((x) => x.c === t));
  ok(!fremd.length, `${was} „${e.t}“: Der Chat sagt „${fremd[0]}“`);
  const rest = zeilen.filter((t) => t !== e.c);
  ok(soll.includes(zeilen.length) && rest.every((t) => allgemein.includes(t)), `${was} „${e.t}“: danach ${zeilen.join(' | ') || 'nichts'}`);
  return !e.c || zeilen.includes(e.c);
}

const echt = Math.random;
Math.random = () => {
  throw new Error('Math.random');
};
try {
  // die Mysterybox: eine nach der anderen
  const box = () => {
    const g = spiel();
    const [kam, witze, zusatz] = [[], [], []];
    for (let i = 0; i < 3 * MYSTERYBOX.length; i++) {
      g.gags.boxT = g.t;
      const [h0, c0] = [g.hinweise.length, g.chat.length];
      for (let k = 0; k < 80; k++) g.step(0.1);
      g.gags.boxT = Infinity;
      const t = g.hinweise[h0]?.text.replace('🎁 Mysterybox: ', '');
      const e = MYSTERYBOX.find((x) => x.t === t);
      ok(e && g.hinweise.length === h0 + 1, `Mysterybox: am Rand steht „${g.hinweise.slice(h0).map((x) => x.text)}“`);
      if (!e) break;
      kam.push(t);
      const [james, , ...danach] = g.chat.slice(c0);
      const name = /^🎁 (\S+) schenkt/.exec(james.text)?.[1];
      if (e.art === 'witz') {
        const witz = danach.shift();
        ok(WITZE.some((w) => w.t === witz.text) && witz.name === name, `Der Schenker ${name} erzählt keinen Witz: ${JSON.stringify(witz)}`);
        ok(danach[0].t - witz.t >= 1 - 1e-6, `Gelacht wird ${(danach[0].t - witz.t).toFixed(1)} s nach dem Witz`);
        witze.push(witz.text);
      }
      ok(passt('Mysterybox', e, danach.map((m) => m.text), MYSTERYBOX, GAGS.mystery.danach) && (!e.c || danach[0].text === e.c), `Mysterybox „${t}“: Zuerst sagt der Chat „${danach[0]?.text}“ statt „${e.c}“`);
      if (e.c) zusatz.push(danach.length - 1);
      ok(danach.every((m) => m.t >= g.hinweise[h0].t + MYSTERY.shake + 1 - 1e-6), `Mysterybox „${t}“: Der Chat reagiert, bevor sie offen ist`);
    }
    return { kam, witze, zusatz };
  };
  // (an Heiligabend: Weihnachtskugel und Adventskalender kommen nur im Advent)
  stelleTag(new Date(2026, 11, 24, 12).getTime());
  zufallKeim(1);
  const a = box();
  runden('Mysterybox', MYSTERYBOX, a.kam);
  ok(a.witze.length === 3 && new Set(a.witze).size === 3, `Witze: ${a.witze.join(' | ')}`);
  const anteil = a.zusatz.reduce((x, y) => x + y, 0) / a.zusatz.length;
  ok(anteil > 0.3 && anteil < 0.7, `nach ${Math.round(anteil * 100)} % der Boxen sagt noch jemand etwas Allgemeines`);

  // derselbe Keim, dieselbe Reihenfolge
  zufallKeim(1);
  ok(box().kam.join() === a.kam.join(), 'derselbe Keim, eine andere Reihenfolge');
  zufallKeim(2);
  ok(box().kam.join() !== a.kam.join(), 'ein anderer Keim, dieselbe Reihenfolge');

  // das Paket: nach jeder Folge am Ort der Packstation eines
  const paket = () => {
    const g = spiel();
    const kam = [];
    for (let i = 0; i < 3 * PAKET_INHALT.length; i++) {
      g.gags.paket.pack = { place: 165, name: 'Hanau' };
      g.gags.paket.picked = true;
      const c0 = g.chat.length;
      for (let k = 0; k < 50; k++) g.step(0.1);
      ok(g.gags.paket.due >= g.t - 5 + PAKET.again[0] - 1e-6, 'Paket: Das nächste kommt zu früh');
      g.gags.paket.due = Infinity;
      const [james, ...danach] = g.chat.slice(c0);
      const t = /^📦 Paket aus der Packstation in Hanau abgeholt! Drin: (.+) 🎉$/.exec(james?.text)?.[1];
      const e = PAKET_INHALT.find((x) => x.t === t);
      ok(e, `Paket: James sagt „${james?.text}“`);
      if (!e) break;
      kam.push(t);
      ok(passt('Paket', e, danach.map((m) => m.text), PAKET_INHALT, GAGS.paket.jubel) && GAGS.paket.jubel.includes(danach[0].text), `Paket „${t}“: danach ${danach.map((m) => m.text).join(' | ')}`);
    }
    return kam;
  };
  runden('Paket', PAKET_INHALT, paket());
  // Im Juli liegt nichts Weihnachtliches darin (Aufgabe 537, 29.12.2026)
  for (const [name, liste] of [['Mysterybox', MYSTERYBOX], ['Paket', PAKET_INHALT]]) ok(liste.filter((e) => /weihnacht|advent/i.test(e.t)).every((e) => e.zeit === 'advent'), `${name}: Weihnachtliches ohne Zeit`);
  stelleTag(new Date(2027, 6, 15, 12).getTime());
  zufallKeim(1);
  const juli = [...box().kam, ...paket()];
  ok(juli.length === 3 * (MYSTERYBOX.length + PAKET_INHALT.length) && !juli.some((t) => /weihnacht|advent/i.test(t)), `Im Juli kommt ${juli.find((t) => /weihnacht|advent/i.test(t))}`);
  stelleTag(null);

  // die Läden: jeder mit seinem eigenen Stapel. Auf dem Weihnachtsmarkt einmal in Köln, wo Adam nichts gekauft hat (dort
  // kommt alles), und in jedem Ort, in dem er etwas gekauft hat (sind es mindestens drei Dinge, kommt nur das). Dort kauft Mini Adam nicht nebenbei,
  // sondern in einer Szene (game/marktkauf.js; was der Chat dazu sagt, prüft tools/marktkauf-test.mjs)
  const vonDort = [...new Set(EINKAEUFE.filter((e) => e.laden === 'weihnachtsmarkt').map((e) => e.ort))];
  ok(vonDort.length === 13 && !vonDort.includes('Köln'), `Einkäufe von ${vonDort.length} Weihnachtsmärkten: ${vonDort}`);
  for (const ort of ['Köln', ...vonDort]) {
    const laden = 'weihnachtsmarkt';
    const [wo] = LAEDEN[laden];
    const alle = EINKAEUFE.filter((e) => e.laden === laden);
    const hiesig = alle.filter((e) => e.ort === ort);
    const dinge = hiesig.length > 2 ? hiesig : alle;
    const g = spiel(null, places.findIndex((p) => p.key === ort));
    const kam = [];
    for (let i = 0; i < 3 * dinge.length; i++) {
      const sec = g.world.trip().section;
      const da = g.gags.angebot(laden, sec.place);
      const e = g.gags.fund.laden[laden]((x) => da.includes(x));
      g.money = 100;
      const bezahlt = g.gags.kaufe(laden, e, sec);
      const text = g.hinweise.at(-1).text;
      ok(da.length === dinge.length && dinge.includes(e) && text === `🛍️ Mitleidskauf ${wo}: ${e.kurz ?? e.t} · −${fmtCent(bezahlt)}`, `${laden} in ${ort}: am Rand steht „${text}“`);
      ok(Math.abs(100 - g.money - bezahlt) < 1e-9 && (e.preis ? bezahlt === e.preis : bezahlt > 0), `${laden} in ${ort}: „${e.t}“ für ${bezahlt} €`);
      kam.push(e.t);
    }
    runden(`${laden} in ${ort}`, dinge, kam);
  }
  // die Läden an der Parklücke, wieder in einer Szene: Zur Chatwahl kommen die örtlichen Stücke und alle allgemeinen mit
  // einer Szene.
  for (const [key, { laden, t }] of Object.entries(LADEN_ORTE)) {
    ok(places.some((p) => p.key === key) && LADEN_ARTEN[laden] && t.length > 0 && t.every((x) => EINKAEUFE.some((e) => e.laden === laden && e.t === x && (!e.ort || e.ort === key)) && LADEN_SZENE[x]), `${key}: ${t} (${laden})`);
    const soll = new Set(t);
    for (const e of EINKAEUFE) if (e.laden === laden && !e.ort && LADEN_SZENE[e.t]) soll.add(e.t);
    const da = ladenDinge(laden, key);
    const namen = new Set(da.map((e) => e.t));
    ok(da.length === soll.size && [...soll].every((name) => namen.has(name)) && da.every((e) => e.laden === laden && (!e.ort || e.ort === key)),
      `${key}: Im Laden gibt es ${[...namen].join(', ')} (${da.length} Artikel), erwartet sind ${[...soll].join(', ')}`);
  }
  for (const laden of Object.keys(LADEN_ARTEN)) {
    const dinge = ladenDinge(laden, 'Hanau');
    ok(dinge.length > 0 && dinge.every((e) => e.laden === laden && !e.ort), `${laden}: In Hanau gibt es ${dinge.map((e) => e.t).join(', ') || 'nichts'}`);
  }
  // die Läden am Straßenrand, im Vorbeigehen. Was es nur in Berlin gab, gibt es in Hanau nicht, und in Berlin nur das
  for (const [laden, key] of EINKAEUFE.filter((e) => e.ort && BAUKASTEN.includes(e.laden)).map((e) => [e.laden, e.ort])) {
    const da = spiel(laden).gags.angebot(laden, places.findIndex((p) => p.key === key));
    ok(da.length > 0 && da.every((e) => e.ort === key), `${laden} in ${key}: ${da.map((e) => e.t)}`);
  }
  for (const [laden, [wo, [lo, hi]]] of Object.entries(LAEDEN).filter(([l]) => BAUKASTEN.includes(l))) {
    const dinge = EINKAEUFE.filter((e) => e.laden === laden && !e.ort);
    const g = spiel(laden);
    const kam = [];
    for (let i = 0; i < 3 * dinge.length; i++) {
      g.gags.mitleid.towns.clear();
      // (mit leerer Kasse kauft er nichts, und es ist auch kein Fundstück weg: Audit 11 zum Mitleidskauf am Weihnachtsmarkt,
      // 22.12.2026. Bis dahin zog er erst und zählte dann das Geld)
      g.gags.mitleid.next = 0;
      g.money = i % 3 === 1 ? 1 : 100;
      const [h0, c0] = [g.hinweise.length, g.chat.length];
      if (g.money < 100) {
        for (let k = 0; k < 20; k++) g.step(0.1);
        ok(g.money === 1 && g.hinweise.length === h0, `${laden}: Mitleidskauf mit 1 € in der Kasse`);
        g.gags.mitleid.next = 0;
        g.money = 100;
      }
      for (let k = 0; k < 95; k++) g.step(0.1);
      const text = g.hinweise[h0]?.text ?? '';
      const bezahlt = Math.round((100 - g.money) * 100) / 100;
      const e = dinge.find((x) => text === `🛍️ Mitleidskauf ${wo}: ${x.kurz ?? x.t} · −${fmtCent(bezahlt)}`);
      ok(e && g.hinweise.length === h0 + 1, `${laden}: am Rand steht „${text}“ bei ${bezahlt} €`);
      if (!e) break;
      kam.push(e.t);
      ok(e.preis ? bezahlt === e.preis : bezahlt >= lo && bezahlt <= hi, `„${e.t}“ kostet ${bezahlt} € statt ${e.preis ?? `${lo} bis ${hi}`} €`);
      const danach = g.chat.slice(c0).map((m) => m.text);
      // (der Chat feiert ihn so begeistert wie eine Folge BrunnenTV: gags.js jubel)
      ok(passt(laden, e, danach, EINKAEUFE, [...GAGS.mitleid.ruf, ...GAGS.mitleid.chat, ...GAGS.mitleid.laden], [8]) && (!e.c || danach[0] === e.c), `${laden} „${e.t}“: danach ${danach.join(' | ')}`);
    }
    runden(laden, dinge, kam);
  }
} finally {
  Math.random = echt;
}

console.log(fails ? `\n${fails} von ${checks} Prüfungen fehlgeschlagen` : `Fundstücke: ${checks} Prüfungen bestanden (${MYSTERYBOX.length} in der Mysterybox, ${BOX_DANACH.length} Zeilen danach, ${WITZE.length} Witze, ${PAKET_INHALT.length} im Paket, ${EINKAEUFE.length} in ${Object.keys(LAEDEN).length} Läden, ${MEGAFON.length} fürs Megafon)`);
process.exit(fails ? 1 : 0);
