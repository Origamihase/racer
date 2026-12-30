// Was Zuschauer zu ihrer Spende schreiben und die erlogenen Berufe im Abspann (src/data-spenden.js, src/data-berufe.js,
// src/game/spendentexte.js): node tools/spendentexte-test.mjs
//   1. Belege: Jeder Text und jeder Beruf hat eine Quelle, und jede steht im Archiv (lib/quellen.mjs). Der Ort einer
//      Ortsspende steht auf der Karte. plan/SPENDENTEXTE.md passt dazu.
//   2. Texte: keiner doppelt, kurz genug für den Chat und den Abspann, ohne eigene »Anführungszeichen«.
//   3. Reihenfolge: In einem Stream kommt jeder einmal dran, bevor sich einer wiederholt, eine Antwort gleich nach ihrem
//      Text und vom selben Zuschauer. Ein Text über einen Ort kommt nur dort. Derselbe Keim, dieselbe Reihenfolge, und
//      keine Zahl aus Math.random.
//   4. Im Spiel: James nennt sie im Chat, an der Ankunft wie unterwegs. Unter dem Namen eines Discord-Fans steht nie
//      einer: Das sind echte Leute, und keiner von ihnen hat das geschrieben.
//   5. Berufe: Jeder kommt vor, je Strecke ein anderer, und der Abspann nennt ihn mit seinem Stream.
import { readFileSync } from 'node:fs';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { anlaesse, quellenFehler } from './lib/quellen.mjs';
import { DATEIEN, LISTEN, tabelle } from './lib/spendentexte-liste.mjs';
import { BERUF_KM, BERUFE, berufFor, WIKI_LISTE } from '../src/data-berufe.js';
import { DISCORD_ANTWORTEN, DISCORD_HERZEN } from '../src/data-discord.js';
import { CHAT } from '../src/data.js';
import * as daten from '../src/data-spenden.js';
import { untag } from '../src/game/parts/stream.js';
import { ORT_ANTEIL, ortsspende, Spendentexte } from '../src/game/spendentexte.js';
import { places } from '../src/map/graph.js';
import { fmtCent } from '../src/util.js';
import { zufallKeim } from '../src/zufall.js';

const { SPENDENZWECKE, SPENDENGRUESSE, ORTSSPENDEN } = daten;

let fails = 0;
let checks = 0;
const ok = (c, text) => {
  checks++;
  if (!c) {
    fails++;
    if (fails <= 40) console.error('  ✗ ' + text);
  }
};

// --- 1. Belege ----------------------------------------------------------------------------------------------------
{
  const warum = anlaesse(DATEIEN.spenden);
  ok(Object.entries(daten).filter(([, v]) => Array.isArray(v)).every(([n]) => LISTEN.some(([l]) => l === n)), 'eine Liste fehlt in tools/lib/spendentexte-liste.mjs LISTEN');
  for (const [name] of LISTEN) {
    ok(warum[name]?.length === daten[name].length, `${name}: ${warum[name]?.length} Zeilen im Quelltext, ${daten[name].length} Einträge (je Eintrag eine Zeile)`);
    for (const e of daten[name]) {
      const fehler = quellenFehler(e.q);
      ok(!fehler.length, `${name} „${e.t}“: ${fehler.join(', ')}`);
    }
  }
  const orte = new Set(places.map((p) => p.key));
  for (const e of ORTSSPENDEN) ok(e.ort === undefined || orte.has(e.ort), `Ortsspende „${e.t}“: Den Ort ${e.ort} kennt die Karte nicht`);
  ok(anlaesse(DATEIEN.berufe).BERUFE.length === BERUFE.length, 'BERUFE: nicht je Beruf eine Zeile im Quelltext');
  for (const b of BERUFE) {
    const fehler = quellenFehler(b.q ?? WIKI_LISTE);
    ok(!fehler.length, `Beruf „${b.job}“: ${fehler.join(', ')}`);
    ok(/^\d\d\.\d\d\.20\d\d, \S/.test(b.src), `Beruf „${b.job}“: „${b.src}“ nennt nicht Tag und Stream`);
  }
  ok(readFileSync(new URL('../plan/SPENDENTEXTE.md', import.meta.url), 'utf8') === tabelle(), 'plan/SPENDENTEXTE.md passt nicht zu den Texten: node tools/aufschriften-liste.mjs');
}

// --- 2. Texte -----------------------------------------------------------------------------------------------------
{
  const alle = LISTEN.flatMap(([n]) => daten[n].flatMap((e) => (e.dann ? [e.t, e.dann] : [e.t])));
  const klein = alle.map((t) => t.toLowerCase());
  ok(new Set(klein).size === alle.length, `ein Text steht doppelt darin: ${klein.filter((t, i) => klein.indexOf(t) !== i)}`);
  for (const t of alle) {
    ok(t === t.trim() && t.length > 0 && !/ {2}|["»«]/.test(t), `„${t}“ hat Leerzeichen am Rand oder eigene Anführungszeichen`);
    // (mit Name und Betrag vier Zeilen im Chat)
    ok(t.length <= 95, `„${t}“ ist mit ${t.length} Zeichen zu lang für den Chat`);
  }
  // „für »…« gespendet“: ohne Punkt am Ende
  for (const e of SPENDENZWECKE) ok(!/[.!?]$/.test(e.t), `Zweck „${e.t}“ endet mit einem Satzzeichen`);
  const jobs = BERUFE.map((b) => b.job.toLowerCase());
  ok(new Set(jobs).size === jobs.length, `ein Beruf steht doppelt darin: ${jobs.filter((t, i) => jobs.indexOf(t) !== i)}`);
  // (im Abspann steht darüber „Mini Adam, “ und darunter der Stream: drei Zeilen auf dem Telefon)
  for (const b of BERUFE) ok(b.job.length <= 82 && b.job === b.job.trim() && !/[.!]$/.test(b.job), `Beruf „${b.job}“: ${b.job.length} Zeichen, oder er endet wie ein Satz`);
}

// --- 3. Reihenfolge -----------------------------------------------------------------------------------------------
{
  const echt = Math.random;
  Math.random = () => {
    throw new Error('Math.random');
  };
  try {
    const texte = new Spendentexte();
    const stelle = (z) => z.what || z.line?.match(/»(.*)«$/)?.[1] || '';
    const zurSpende = [...SPENDENZWECKE, ...SPENDENGRUESSE];
    const antwort = new Map([...zurSpende, ...ORTSSPENDEN].filter((e) => e.dann).map((e) => [e.t, e.dann]));
    const antworten = new Set(antwort.values());
    ok(antwort.size >= 2, `${antwort.size} Texte mit Antwort: Die Prüfung darunter prüft nichts`);

    // drei volle Runden an Spenden, bei denen etwas dabeisteht
    let zuletzt = '';
    for (let runde = 0; runde < 3; runde++) {
      const da = [];
      while (da.length < zurSpende.length) {
        const name = `Gast${checks}`;
        const z = texte.spende(name, 5, true);
        const t = stelle(z);
        ok(z.name === name && t && (z.what ? !z.line : z.line === `${name} hat ${fmtCent(5)} gespendet: »${t}«`), `Spende von ${name}: ${JSON.stringify(z)}`);
        ok(t !== zuletzt, `„${t}“ kam zweimal hintereinander`);
        da.push(t);
        zuletzt = t;
        if (!antwort.has(t)) continue;
        // die nächste Spende trägt die Antwort und denselben Namen, auch wenn dort nichts stehen sollte
        const n = texte.spende('jemand anders', 7.5, false);
        ok(n.name === name && n.line === `${name} hat ${fmtCent(7.5)} gespendet: »${antwort.get(t)}«`, `nach „${t}“: ${JSON.stringify(n)}`);
      }
      ok(new Set(da).size === zurSpende.length, `Runde ${runde + 1}: ${new Set(da).size} von ${zurSpende.length} Texten verschieden`);
    }
    // ohne Text bleibt es bei James’ gewöhnlicher Zeile, und ein Discord-Fan bekommt nie einen
    ok(stelle(texte.spende('Gast', 5, false)) === '', 'eine Spende ohne Text hat einen');
    for (let i = 0; i < 400; i++) {
      const z = texte.spende('Fan', 5, true, true);
      ok(z.name === 'Fan' && stelle(z) === '' && !z.line, `Discord-Fan: ${JSON.stringify(z)}`);
    }
    // … auch die Antwort eines anderen nicht: Sie wartet, bis jemand spendet, der keiner ist, höchstens bis zum nächsten Stream
    const bisZurAntwort = () => {
      for (;;) {
        const z = texte.spende('Zappel', 5, true);
        if (antwort.has(stelle(z))) return antwort.get(stelle(z));
      }
    };
    let soll = bisZurAntwort();
    ok(stelle(texte.spende('Fan', 5, true, true)) === '' && stelle(texte.spende('Gast', 5, false)) === soll, 'die Antwort ging an einen Discord-Fan oder verloren');
    soll = bisZurAntwort();
    texte.reset();
    ok(stelle(texte.spende('Gast', 5, false)) === '', `„${soll}“ kam erst im nächsten Stream`);

    // Ortsspenden: an jedem Ort der Karte, eine bis sechs Spenden
    const vonHier = (ort) => ORTSSPENDEN.filter((e) => e.ort === ort).map((e) => e.t);
    const irgendwo = new Set(ORTSSPENDEN.filter((e) => !e.ort).map((e) => e.t));
    const gesehen = new Set();
    let [platz, mitText, mitOrt] = [0, 0, 0];
    for (let runde = 0; runde < 12; runde++) {
      for (const { key } of places) {
        const hier = vonHier(key);
        const n = 1 + ((runde + checks) % 6);
        const da = texte.ortsspenden(key, n);
        ok(da.length === n, `${key}: ${da.length} Texte für ${n} Spenden`);
        if (hier.length) mitOrt++;
        ok(!hier.length || hier.includes(da[0]), `${key}: Die erste Ortsspende trägt „${da[0]}“ statt eines Texts über diesen Ort`);
        da.forEach((t, i) => {
          gesehen.add(t);
          ok(!t || irgendwo.has(t) || (i === 0 && hier.includes(t)) || antwort.get(da[i - 1]) === t, `${key}, Spende ${i + 1}: „${t}“ gehört nicht hierher`);
          ok(!antworten.has(t) || antwort.get(da[i - 1]) === t, `${key}: Die Antwort „${t}“ kam ohne ihren Text`);
          ok(!antwort.has(t) || da[i + 1] === antwort.get(t), `${key}: Auf „${t}“ folgt „${da[i + 1]}“`);
          if (!antworten.has(t) && !(i === 0 && hier.length)) {
            platz++;
            if (t) mitText++;
          }
        });
      }
    }
    ok(mitOrt > 300, `nur ${mitOrt} Ankünfte an einem Ort mit eigenem Text`);
    ok(ORTSSPENDEN.every((e) => gesehen.has(e.t)) && [...antworten].filter((t) => ORTSSPENDEN.some((e) => e.dann === t)).every((t) => gesehen.has(t)), 'eine Ortsspende kam nie vor');
    ok(Math.abs(mitText / platz - ORT_ANTEIL) < 0.03, `${mitText} von ${platz} übrigen Ortsspenden mit Text statt etwa ${ORT_ANTEIL * 100} %`);

    // derselbe Keim, dieselbe Reihenfolge
    const reihe = (k) => {
      zufallKeim(k);
      texte.reset();
      return Array.from({ length: 40 }, () => stelle(texte.spende('Gast', 5, true))).join('|') + texte.ortsspenden('Gifhorn', 6).join('|');
    };
    const a = reihe(5);
    ok(a === reihe(5) && a !== reihe(6), 'mit demselben Keim muss dieselbe Reihenfolge kommen, mit einem anderen eine andere');
  } finally {
    Math.random = echt;
  }
}

// --- 4. Im Spiel --------------------------------------------------------------------------------------------------
let imSpiel = 0;
{
  const fans = [...DISCORD_HERZEN, ...DISCORD_ANTWORTEN.map((a) => a.name)];
  for (const seed of [3, 11]) {
    const { game, log, step } = makeStream({ driver: DRIVERS.mittel, seed, endless: true });
    step(20);
    ok(fans.every((n) => game.discord.ist(n)) && !game.discord.ist('Gast'), 'die Discord-Fans kennen sich selbst nicht');
    // 240 Spenden, jede vierte von einem Discord-Fan
    const gibt = game.discord.gibt;
    const texte = new Set([...SPENDENZWECKE, ...SPENDENGRUESSE].flatMap((e) => [e.t, e.dann]));
    const kam = [];
    let vonFans = 0;
    for (let i = 0; i < 240; i++) {
      const fan = i % 4 === 3 ? fans[i % fans.length] : null;
      game.discord.gibt = (art) => (art === 'spende' ? fan : gibt.call(game.discord, art));
      const vorher = log.chat.length;
      game.onStream({ type: 'donation', amount: 5 });
      const zeile = log.chat.slice(vorher).find((m) => m.bot === 'james')?.text ?? '';
      const t = /»(.*)«/.exec(zeile)?.[1];
      ok(/ hat 5,00\s€ (für ».+« )?gespendet(: ».+«|!)$/.test(zeile), `Saat ${seed}: James schreibt „${zeile}“`);
      if (fans.some((n) => zeile.startsWith(n + ' '))) {
        vonFans++;
        ok(!t, `Saat ${seed}: Unter dem Namen eines Discord-Fans steht „${zeile}“`);
      }
      if (t) kam.push(t);
    }
    game.discord.gibt = gibt;
    ok(vonFans > 30, `Saat ${seed}: Nur ${vonFans} Spenden von Discord-Fans, das prüft nichts`);
    ok(kam.length > 40 && kam.every((t) => texte.has(t)) && new Set(kam).size === kam.length, `Saat ${seed}: ${kam.length} Spenden mit Text, ${new Set(kam).size} verschieden (jeder kommt einmal dran, bevor sich einer wiederholt)`);
    imSpiel += kam.length;

    // die Ankunft und der Zwischenstopp: James’ Zeilen am Ziel, die erste über diesen Ort
    for (const ort of ['Gifhorn', 'Kassel', 'Hanau']) {
      const place = places.findIndex((p) => p.key === ort);
      const hier = ORTSSPENDEN.filter((e) => e.ort === ort).map((e) => e.t);
      const vorher = log.chat.length;
      game.ortsspenden({ place, name: ort }, [3, 4, 5]);
      step(8);
      const zeilen = log.chat.slice(vorher).filter((m) => m.bot === 'james' && m.text.startsWith('Ortsspende von ')).map((m) => m.text);
      ok(zeilen.length >= 3 && zeilen.every((z) => /^Ortsspende von .+: \d+,\d\d\s€( für ».+«)?$/.test(z)), `Saat ${seed}, ${ort}: ${zeilen.join(' | ')}`);
      ok(!hier.length || hier.some((t) => zeilen.some((z) => z.endsWith(`: ${fmtCent(3)} für »${t}«`))), `Saat ${seed}: In ${ort} nennt keine Ortsspende den Ort: ${zeilen.join(' | ')}`);
    }
  }
  ok(ortsspende('Gast', 5, '') === `Ortsspende von Gast: ${fmtCent(5)}` && ortsspende('Gast', 5, 'Südpol') === `Ortsspende von Gast: ${fmtCent(5)} für »Südpol«`, 'James’ Zeile zur Ortsspende');
  // Über die Ortsspenden redet der Chat erst, wenn James die erste gemeldet hat (Audit 11 R82-A32)
  {
    const { log, step } = makeStream({ driver: DRIVERS.mittel, seed: 5, endless: true });
    step(1800);
    const dazu = new Set(CHAT.ortsspende.map(untag));
    const james = log.chat.filter((m) => m.bot === 'james' && m.text.startsWith('Ortsspende von '));
    const gesagt = log.chat.filter((m) => !m.bot && dazu.has(m.text));
    const zuFrueh = gesagt.filter((m) => !james.some((j) => m.t > j.t && m.t - j.t < 8));
    ok(gesagt.length >= 2 && !zuFrueh.length, `Der Chat redet über Ortsspenden, ehe eine da ist: ${zuFrueh.map((m) => m.text).join(' | ') || `nur ${gesagt.length} Zeilen, das prüft nichts`}`);
  }
  // onArrive und der Zwischenstopp gehen denselben Weg
  const ziel = readFileSync(new URL('../src/game/parts/ziel.js', import.meta.url), 'utf8');
  ok((ziel.match(/this\.ortsspenden\(t, /g) ?? []).length === 2 && !/'Ortsspende von/.test(ziel), 'ziel.js: Ankunft oder Zwischenstopp schreibt die Ortsspenden an spendentexte.js vorbei');
}

// --- 5. Berufe ----------------------------------------------------------------------------------------------------
{
  const reihe = BERUFE.map((_, i) => berufFor((i + 0.5) * BERUF_KM));
  ok(new Set(reihe).size === BERUFE.length, `${new Set(reihe).size} von ${BERUFE.length} Berufen kommen vor`);
  for (const km of [0, 0.4, 7, 44, 60, 123, 900, NaN, undefined, -3]) ok(berufFor(km)?.job, `nach ${km} km gibt es keinen Beruf`);
  ok(berufFor(0) !== berufFor(BERUF_KM) && berufFor(30) !== berufFor(60) && berufFor(60) !== berufFor(90), 'zwei verschieden lange Streams, derselbe Beruf');
  const game = readFileSync(new URL('../src/game/game.js', import.meta.url), 'utf8');
  const menus = readFileSync(new URL('../src/ui/menus.js', import.meta.url), 'utf8');
  ok(/beruf: berufFor\(/.test(game) && /o\.beruf\.job/.test(menus) && /o\.beruf\.src/.test(menus), 'der Abspann nennt den Beruf oder seinen Stream nicht mehr');
}

console.log(fails ? `\n${fails} von ${checks} Prüfungen fehlgeschlagen` : `Spendentexte: ${checks} Prüfungen bestanden (${SPENDENZWECKE.length} Zwecke, ${SPENDENGRUESSE.length} Grüße, ${ORTSSPENDEN.length} Ortsspenden, ${BERUFE.length} Berufe; ${imSpiel} Spenden mit Text im Spiel)`);
process.exit(fails ? 1 : 0);
