// Prüfstand: Was der Chat zu einer Spende sagt, passt zu ihrem Betrag (data.js ALTER_SKALA und ZUM_BETRAG, Game.donate).
// Klasse: Eine Zeile nennt einen Betrag, den gerade niemand gespendet hat, oder zu jedem Fünftel-Alter kommt derselbe Ruf.
// (22.12.2026: „25 €? Das ist schon vom Datenvolumen her eine Stunde“ stand in CHAT.thanks und kam nach jeder Spende, auch
// nach 2 €; zu 20 € gab es nur drei Rufe, einer kam 14-mal in einer Stunde.)
//   1. Jeder Betrag: Nennt eine Zeile am Anfang einen Betrag („20 €? …“, „77,77 €! …“), ist es genau dieser. Der Bruch
//      im Ruf stimmt („Zwei Neuntel Alter“ zu 22,22 €), und zu Beträgen ohne Bruch ruft niemand einen. Was zu genau
//      einem Betrag gehört, kommt auch keinen Cent daneben (alle Cent-Beträge bis 150 €).
//   2. Vorräte für alle Beträge (CHAT.thanks, Sammelaktionen, Ortsspenden …) fragen nie nach einem festen Betrag.
//   3. Ab 100 € rufen drei „Alter“, und kein Ruf darunter behauptet ein ganzes. Dicht aufeinander folgende Spenden
//      bringen keine Randbemerkung zweimal (Game.nebenbei).
//   4. Im Stream: Zeilen zu einem Betrag kommen nur kurz nach einer Spende, zu der sie passen, und keine öfter als
//      siebenmal in der Stunde.
//   node tools/alter-test.mjs
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { CHAT, alterReaction, betragSpruch } from '../src/data.js';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
};
const zahl = (t) => Number(t.replace(',', '.'));
/** Der Betrag, mit dem eine Zeile beginnt („20 €? …“, „12,34 €. …“), sonst null. */
const vorn = (l) => {
  const m = /^(?:\[[^\]]*\] )?„?(\d+(?:,\d+)?) €[?!:.]/.exec(l);
  return m ? zahl(m[1]) : null;
};

// --- 1. jeder Betrag ----------------------------------------------------------------------------------------------
// (die Beträge der Stream-Kasse, economy.js TIERS, dazu krumme aus Rahmen und Sammelaktionen)
const BETRAEGE = [1, 1.5, 2, 2.5, 3, 3.33, 4, 4.2, 5, 6, 7.77, 8, 10, 10.01, 11.11, 12, 12.34, 13.37, 14, 15, 17, 20, 22.22, 25, 30, 33.33,
  40, 42, 50, 55.55, 66.66, 75, 77.77, 80, 100, 111.11, 123.45, 1000];
const BRUCH = [
  [/^(Ein )?Zehntel-Alter|\bZehntel-Alter,/, 1 / 10], [/^(Ein )?Neuntel-Alter/, 1 / 9], [/Fünftel-Alter(?! mit|, leicht)/, 1 / 5],
  [/^Zwei Neuntel Alter/, 2 / 9], [/^(Ein )?Viertel-Alter/, 1 / 4], [/^(Ein )?Drittel-Alter/, 1 / 3], [/^Drei-Zehntel-Alter/, 3 / 10],
  [/^(Ein )?(Mittelalter|MITTELALTER)|halbes Alter/, 1 / 2], [/^Fünf Neuntel Alter/, 5 / 9], [/(zwei Drittel|Zwei[- ]Drittel)[- ]Alter/, 2 / 3],
  [/^(Ein )?Dreiviertel-Alter|Viertel vor Alter/, 3 / 4], [/^Sieben Neuntel Alter/, 7 / 9],
];
const jeBetrag = new Map();
for (const e of BETRAEGE) {
  const rufe = alterReaction(e) ?? [];
  const spruch = betragSpruch(e) ?? [];
  const alle = [...rufe, ...spruch, ...(e >= 100 ? CHAT.alter100 : [])];
  jeBetrag.set(e, new Set(alle));
  ok(new Set(alle).size === alle.length, `${e} €: eine Zeile steht zweimal im Vorrat`);
  for (const l of alle) {
    const v = vorn(l);
    ok(v === null || v === e, `${e} €: Der Chat schreibt „${l}“`);
    if (/^Ist das schon|^Mehr als/.test(l)) continue; // (die vergleichen zwei Stufen, statt eine auszurufen)
    for (const [re, teil] of BRUCH) {
      // (ein Mittelalter reicht von 50 bis unter 60 €, ein Zehntel-Alter nimmt den Cent obendrauf nicht genau)
      const breit = teil === 1 / 2 ? e >= 50 && e < 60 : Math.abs(e / 100 - teil) < 0.0002;
      if (re.test(l)) ok(breit, `${e} €: Der Bruch in „${l}“ stimmt nicht`);
    }
  }
}
for (const [e, n] of [[10, 8], [11.11, 5], [20, 12], [22.22, 6], [25, 10], [33.33, 8], [50, 12], [55.55, 8], [66.66, 6], [75, 6], [77.77, 8]]) {
  ok(jeBetrag.get(e).size >= n, `${e} €: nur ${jeBetrag.get(e).size} Zeilen im Vorrat, erwartet mindestens ${n}`);
}
for (const e of [1, 2, 4, 12, 17, 40]) ok(!alterReaction(e) && !betragSpruch(e), `${e} €: geht nicht auf und hat keinen Spruch, der Chat ruft trotzdem`);
ok(!alterReaction(42) && !alterReaction(30), 'zu 42 € und 30 € ruft der Chat wie zu einem glatten Bruch');
{
  // (Codex sah es am 22.12.2026: Zu 33,50 € lobte der Chat die „super schöne Schnapszahl“)
  const nurGenau = new Set(Object.keys(CHAT).filter((k) => /^alter\d|^schnapszahl$/.test(k)).flatMap((k) => CHAT[k]));
  const daneben = [];
  for (let c = 1; c <= 15000; c++) {
    const e = c / 100;
    const l = [...(alterReaction(e) ?? []), ...(betragSpruch(e) ?? [])].find((x) => (jeBetrag.has(e) ? CHAT.schnapszahl.includes(x) && !/^(\d)\1+$/.test(c) : nurGenau.has(x)));
    if (l) daneben.push(`${e} €: „${l}“`);
  }
  ok(!daneben.length, `${daneben.length} Beträge bekommen eine Zeile, die zu einem anderen gehört (${daneben.slice(0, 2).join(' · ')})`);
}

// --- 2. Vorräte für alle Beträge ----------------------------------------------------------------------------------
{
  const skala = new Set([...jeBetrag.values()].flatMap((s) => [...s]));
  // (zehner… sind Rufe zu Geboten ab 100 €, einblendung gehört zu genau 4 €)
  const funde = Object.entries(CHAT)
    .filter(([k, v]) => Array.isArray(v) && !/^(zehner|einblendung)/.test(k))
    .flatMap(([k, v]) => v.filter((l) => vorn(l) !== null && !skala.has(l)).map((l) => `${k}: ${l}`));
  ok(!funde.length, `Zeilen für jede Spende nennen einen festen Betrag (${funde.join(' · ')})`);
  const leer = Object.keys(CHAT).filter((k) => /^alter|^schnapszahl/.test(k) && !CHAT[k].every((l) => skala.has(l)));
  ok(!leer.length, `Töpfe zur Alter-Skala, deren Zeilen zu keinem Betrag kommen: ${leer.join(', ')}`);
}

// --- 3. ab 100 € --------------------------------------------------------------------------------------------------
{
  const S = makeStream({ seed: 4, endless: true, driver: DRIVERS.mittel });
  const g = S.game;
  const later = g.later;
  let wenig = 0;
  let moment = 0;
  try {
    g.later = (at, fn) => fn(); // alles sofort
    for (let k = 0; k < 60; k++) {
      const vor = S.log.chat.length;
      g.donate('Prüferin', [100, 111.11, 123.45][k % 3], '');
      const t = S.log.chat.slice(vor).filter((l) => !l.bot).map((l) => l.text);
      if (t.filter((x) => alterReaction(100).includes(x)).length < 3) wenig++;
      if (t.some((x) => CHAT.alter100.includes(x))) moment++;
    }
  } finally {
    g.later = later;
  }
  ok(wenig === 0, `ab 100 €: ${wenig} von 60 Spenden bekamen keine drei Rufe`);
  ok(moment >= 10, `ab 100 €: nur ${moment} von 60 Spenden erinnerten an einen Alter-Moment`);
  ok(alterReaction(100).every((l) => /alter|eskalation/i.test(l) && !/fast|knapp|mittel|drittel|viertel|zehntel|neuntel/i.test(l)), 'ab 100 €: ein Ruf ist kein ganzes „Alter“');
  // (wer darunter „Alter!“ ruft, nimmt es im selben Satz zurück)
  for (const e of [66.66, 75, 77.77, 80]) {
    const ganz = alterReaction(e).filter((l) => /^alter\b/i.test(l) && !/fast|mittelalter/i.test(l));
    ok(!ganz.length, `${e} €: Der Chat ruft ein ganzes „Alter“ (${ganz[0]})`);
  }
}

{
  // … und Spenden im selben Augenblick: Die Randbemerkungen stehen noch aus, wenn die nächste ausgesucht wird
  const S = makeStream({ seed: 21, endless: true, driver: DRIVERS.mittel });
  const g = S.game;
  let kam = 0;
  for (let k = 0; k < 40; k++) {
    g.t += 1000; // (die Ruhezeit ist vorbei)
    const offen = [];
    const later = g.later;
    g.later = (at, fn) => offen.push(fn);
    for (let i = 0; i < 4; i++) g.nebenbei(CHAT.alter15, 0.8, 0.7);
    g.later = later;
    const vor = S.log.chat.length;
    for (const fn of offen) fn();
    const t = S.log.chat.slice(vor).map((l) => l.text);
    kam += t.length;
    ok(new Set(t).size === t.length, `vier Spenden zu 15 € kurz nacheinander: Eine Randbemerkung kommt zweimal (${t[0]})`);
  }
  ok(kam >= 40, `Randbemerkungen zu 15 €: nur ${kam} in 40 Runden – prüft der Abschnitt noch?`);
}

// --- 4. im Stream -------------------------------------------------------------------------------------------------
{
  const passt = (l, e) => alterReaction(e)?.includes(l) || betragSpruch(e)?.includes(l) || (e >= 100 && CHAT.alter100.includes(l));
  const skala = new Set([...jeBetrag.values()].flatMap((s) => [...s]));
  let zeilen = 0;
  let spenden = 0;
  const falsch = [];
  const oft = [];
  for (const seed of [11, 12]) {
    const S = makeStream({ seed, endless: true, live: true, driver: DRIVERS.mittel });
    const g = S.game;
    const donate = g.donate.bind(g);
    const letzte = [];
    g.donate = (name, amount, what, o) => {
      letzte.push([g.t, amount]);
      spenden++;
      return donate(name, amount, what, o);
    };
    const n = new Map();
    let gelesen = 0;
    for (let k = 0; k < 3600; k++) {
      S.step(1);
      for (; gelesen < S.log.chat.length; gelesen++) {
        const l = S.log.chat[gelesen];
        if (l.bot || !skala.has(l.text)) continue;
        zeilen++;
        n.set(l.text, (n.get(l.text) ?? 0) + 1);
        if (!letzte.some(([t, e]) => l.t >= t && l.t - t < 6 && passt(l.text, e))) falsch.push(`Keim ${seed}, ${Math.round(l.t)} s: „${l.text}“`);
      }
    }
    for (const [l, k] of n) if (k > 7) oft.push(`Keim ${seed}: ${k}× „${l}“`);
  }
  ok(zeilen > 200, `im Stream: nur ${zeilen} Zeilen zu ${spenden} Spenden – prüft der Abschnitt noch?`);
  ok(!falsch.length, `im Stream: ${falsch.length} Zeilen ohne passende Spende davor (${falsch.slice(0, 3).join(' · ')})`);
  ok(!oft.length, `im Stream: zu oft in einer Stunde (${oft.slice(0, 4).join(' · ')})`);
  console.log(`Im Stream: ${zeilen} Zeilen zur Skala, ${spenden} Spenden`);
}

console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);
console.log('Alter-Skala: in Ordnung');
