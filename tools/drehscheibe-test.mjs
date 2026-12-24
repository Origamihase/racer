// Prüfstand der Minispiele am Kaugummiautomaten (der Eigentümer, 24.12.2026: „Die Minigames bei AutomatenTV (Kaugummis) sind
// generell eine sehr gute Idees. Sie sollten aber noch überarbeitet und besser erklärt werden.“): die Drehscheibe
// (src/game/drehscheibe.js) und die sechs Wetten darauf (kaugummiwetten.js).
//   1. Die Scheibe springt nie, und zurück dreht sie sich höchstens das halbe Fach, um das es einrastet
//   2. Heraus fällt, was über dem Loch lag; knapp daneben zählt noch, weiter weg heißt es „zu früh“ oder „zu spät“
//   3. Was nachrutscht: der gesuchte im richtigen Abstand, Lücken nie direkt neben ihm, mit Deckeln je Durchgang mehr leere
//   4. Gleich drauflosdrücken trifft nie, und der gesuchte ist rechtzeitig zu sehen
//   5. Wie schwer: Wer übt, schafft jede Wette fast immer, wer ab und zu spielt, gut die Hälfte, wer hämmert oder rät, kaum
//   6. Ein langsames Gerät spielt dasselbe Spiel
// Bis dahin entschied in fünf der sechs Wetten allein der Zufall, und die Taste machte den Automaten nur schneller.
//   node tools/drehscheibe-test.mjs --zeig   druckt, wie oft wer welche Wette schafft
import { Drehscheibe, SCHEIBE } from '../src/game/drehscheibe.js';
import { KG_WETTEN, KG_KAPUTT, KG_FOLGE } from '../src/game/kaugummiwetten.js';
import { KG } from '../src/game/kaugummi.js';
import { KAMMER } from '../src/world/xxl/kaugummi.js';
import { mulberry32 } from '../src/util.js';
import { runde, spieler } from './lib/kaugummirunde.mjs';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
};
const N = SCHEIBE.n;
const mod = (a) => ((a % N) + N) % N;
const ALLE = [...KG_WETTEN, KG_KAPUTT];
const wo = (w) => `Wette ${w.nr}${w.kaputt ? ' in Alsfeld' : ''}`;

// --- 1. Sie läuft ----------------------------------------------------------------------------------------------------------
for (const w of ALLE) {
  for (let saat = 1; saat <= 6; saat++) {
    const S = new Drehscheibe(w.rad, mulberry32(saat), 0);
    const wurf = mulberry32(saat + 99);
    let vor = S.lage(0);
    let [zurueck, sprung] = [0, 0];
    let z = 0;
    let rastet = -1; // bis dahin rastet das gezogene Fach ein, und so weit ging es dabei zurück
    let halb = 0;
    // (schnell weiter dreht sie nach einem Halt: höchstens wirbelUm Fächer in SCHEIBE.wirbel Sekunden, in der Mitte
    // doppelt so schnell)
    const schnell = (2 * SCHEIBE.wirbelUm[1]) / SCHEIBE.wirbel / 60;
    for (let t = 1 / 60; t < 25 && z < w.n; t += 1 / 60) {
      S.tick(t);
      if (wurf() < 0.03) {
        const c = S.druck(t);
        if (c) {
          z++;
          rastet = t + (w.rad.rutsch ? SCHEIBE.rutsch : SCHEIBE.rast) + 1 / 60;
          halb = 0;
          S.setzeStand(z / w.n, t);
          S.durchgang(t + c.fall);
        }
      }
      const l = S.lage(t);
      if (l < vor) halb += vor - l;
      if (l < vor - 1e-6 && (t > rastet || w.rad.fluss || halb > 0.5 + SCHEIBE.kulanz + 0.2)) zurueck++;
      if (l > vor + schnell + 0.02) sprung++;
      vor = l;
    }
    ok(!zurueck && !sprung, `${wo(w)}, Saat ${saat}: Die Scheibe läuft in ${zurueck} Bildern zurück und springt in ${sprung}`);
  }
}

// --- 2. Der Druck ----------------------------------------------------------------------------------------------------------
{
  // auf das nächste gute Fach gezielt, um ab Fächer daneben (minus: zu früh), auf genau dem Bild gedrückt
  const druck = (w, ab, saat) => {
    const S = new Drehscheibe(w.rad, mulberry32(saat), 0);
    let t = S.frei + 1.5;
    S.tick(t);
    // (sein Nachbar soll nicht auch gut sein, sonst trifft man den)
    for (let i = 0; i < 400; i++, t += 0.05) {
      S.tick(t);
      const T = S.naechstes(t + 0.6);
      if (T === null) continue;
      const seh = T - SCHEIBE.vorlauf + ab / S.lauf.bei(t).v;
      const j = Math.round(S.lage(seh) - ab + S.rutsch);
      if (S.gut(j - 1) || S.gut(j + 1) || j > S.oben - 1) continue;
      const f = S.fach[mod(j)];
      return { c: S.druck(seh + SCHEIBE.vorlauf), j: mod(j), f };
    }
    return null;
  };
  const mitZiel = KG_WETTEN.filter((w) => w.rad.ziel);
  ok(mitZiel.length === 3, `drei Wetten mit gesuchter Farbe (${mitZiel.map((w) => w.nr)})`);
  for (const w of mitZiel) {
    let n = 0;
    for (let saat = 1; saat <= 20; saat++) {
      for (const [ab, urteil] of [[0, 'genau'], [-0.1, 'genau'], [0.1, 'genau'], [-0.4, 'treffer'], [0.4, 'treffer'], [-0.6, 'treffer'], [0.6, 'treffer'], [-1, 'frueh'], [1, 'spaet'], [-1.9, 'frueh'], [1.9, 'spaet']]) {
        const D = druck(w, ab, saat);
        if (!D) continue;
        n++;
        const gut = urteil === 'genau' || urteil === 'treffer';
        ok(D.c && D.c.urteil === urteil && D.c.gut === gut && (!gut || (D.c.i === D.j && D.c.f === w.rad.ziel)), `${wo(w)}, Saat ${saat}, ${ab} Fächer daneben: ${JSON.stringify(D.c)}, erwartet ${urteil}`);
      }
    }
    ok(n >= 150, `${wo(w)}: nur ${n} Drücke geprüft`);
  }
  // sieht jemand ein älteres Bild (langsames Handy), zählt, was darauf zu sehen war
  const w4 = KG_WETTEN[3];
  for (const alt of [0.05, 0.1, 0.15]) {
    let n = 0;
    for (let saat = 1; saat <= 20; saat++) {
      const S = new Drehscheibe(w4.rad, mulberry32(saat), 0);
      S.tick(1);
      const T = S.naechstes(1.2);
      if (T === null) continue;
      const seh = T - SCHEIBE.vorlauf;
      const c = S.druck(seh + alt, seh);
      n++;
      ok(c && c.gut && c.urteil === 'genau', `Bild ${alt} s alt, Saat ${saat}: ${JSON.stringify(c)}`);
    }
    ok(n >= 10, `Bild ${alt} s alt: nur ${n} geprüft`);
  }
  // ein Fach gilt je Umlauf nur einmal, und solange sie steht oder schnell weiterdreht, zählt kein Druck
  for (const w of ALLE) {
    const S = new Drehscheibe(w.rad, mulberry32(3), 0);
    const t = S.frei + 1;
    const c = S.druck(t);
    ok(c && S.fach[c.i] === null, `${wo(w)}: Das gezogene Fach ist danach leer`);
    ok(S.druck(t + 0.01) === null, `${wo(w)}: Zwei Drücke hintereinander ziehen zweimal`);
    if (!w.rad.fluss) ok(!S.bereit(t + SCHEIBE.rast + SCHEIBE.halt) && S.bereit(S.frei), `${wo(w)}: Gedrückt werden kann, solange sie steht`);
  }
}

// --- 3. Was in den Fächern liegt -------------------------------------------------------------------------------------------
for (const w of ALLE) {
  const { rad } = w;
  const farben = Object.keys(rad.farben);
  ok(farben.every((f) => KAMMER[w.kammer].farben[f]), `${wo(w)}: Farben, die ihre Kammer nicht hat`);
  for (let saat = 1; saat <= 12; saat++) {
    const S = new Drehscheibe(rad, mulberry32(saat), 0);
    // alles, was in 200 Fächern vorbeikommt, der Reihe nach
    const reihe = S.fach.map((_, i) => S.fach[mod(S.oben - N + 1 + i)]);
    for (let t = 0; reihe.length < 200 && t < 100; t += 0.02) {
      const o = S.oben;
      S.tick(t);
      for (let i = o + 1; i <= S.oben; i++) reihe.push(S.fach[mod(i)]);
    }
    if (rad.defekt) {
      ok(reihe.every((f) => f === null), `${wo(w)}: In der kaputten Säule liegt etwas`);
      continue;
    }
    ok(reihe.every((f) => f === null || farben.includes(f)), `${wo(w)}, Saat ${saat}: fremde Farbe in den Fächern`);
    const bei = (was) => reihe.flatMap((f, i) => (f === was ? [i] : []));
    if (rad.fest) ok(bei(null).length === 0, `${wo(w)}: Am Anfang sind Fächer leer`);
    const lagen = (L, [von, bis], was, spiel = 0) => {
      const falsch = L.slice(1).map((x, i) => x - L[i]).slice(1).filter((d) => d < von || d > bis + spiel);
      ok(L.length > 4 && !falsch.length, `${wo(w)}, Saat ${saat}: ${was} im Abstand von ${falsch} Fächern (erwartet ${von} bis ${bis}), ${L.length} Stück`);
    };
    if (rad.ziel) lagen(bei(rad.ziel), rad.abstand, 'gesuchte');
    // (eine Lücke wartet, wenn neben ihr ein gesuchter läge)
    if (rad.luecke) lagen(bei(null), rad.luecke, 'Lücken', rad.ziel ? 3 : 0);
    if (rad.ziel && rad.luecke) ok(bei(null).every((i) => reihe[i - 1] !== rad.ziel && reihe[i + 1] !== rad.ziel), `${wo(w)}, Saat ${saat}: eine Lücke direkt neben einem gesuchten`);
  }
}
{
  // mit Deckeln: je Durchgang so viele leere wie angesagt, nie zwei nebeneinander, und sie sind lange genug zu sehen
  const w = KG_WETTEN.find((x) => x.rad.deckel);
  const { rad } = w;
  ok(w.n === rad.zuege * rad.deckel.length, `${wo(w)}: ${rad.deckel.length} Durchgänge zu ${rad.zuege} sind nicht ${w.n} Ziehungen`);
  for (let saat = 1; saat <= 30; saat++) {
    const S = new Drehscheibe(rad, mulberry32(saat), 0);
    let t = 0;
    for (const leere of rad.deckel) {
      const L = S.fach.flatMap((f, i) => (f === null ? [i] : []));
      ok(L.length === leere && !L.some((i) => L.includes(mod(i + 1))), `${wo(w)}, Saat ${saat}: leer sind ${L}, erwartet ${leere}, keine zwei nebeneinander`);
      ok(S.auf.bis - S.auf.von >= 0.9 + 0.4 * leere && !S.bereit(S.auf.bis), `${wo(w)}: ${leere} leere nur ${(S.auf.bis - S.auf.von).toFixed(1)} s zu sehen`);
      ok(S.zu((S.auf.von + S.auf.bis) / 2 + 0.2) === 0 && S.zu(S.auf.bis + SCHEIBE.deckel) > 0.99, `${wo(w)}: Die Deckel gehen nicht auf und wieder zu`);
      t = S.frei + 0.1;
      for (let i = 0; i < rad.zuege; t += 0.05) if (S.druck(t)) i++;
      S.durchgang(t);
    }
    ok(!S.durchgang(t + 1), `${wo(w)}: ein vierter Durchgang`);
  }
}

// --- 4. Drauflosdrücken hilft nicht, und man sieht, was kommt ----------------------------------------------------------------
for (const w of KG_WETTEN.filter((x) => x.rad.ziel)) {
  let [sofort, spaet] = [0, 0];
  let frueh = Infinity;
  for (let saat = 1; saat <= 100; saat++) {
    const H = runde(w.nr, { seed: saat, money: 50 });
    H.kg.press();
    H.step(KG.aus + 0.1);
    H.kg.press();
    const t0 = H.g.t;
    const { S } = H.kg.run;
    ok(S.fach.includes(w.rad.ziel), `${wo(w)}, Saat ${saat}: Beim Start ist kein gesuchter zu sehen`);
    // so bald ein gesuchter das Loch erreicht
    let da = null;
    for (let t = t0; da === null && t < t0 + 6; t += 0.02) {
      S.tick(t);
      if (S.gut(Math.round(S.lage(t) + S.rutsch)) && t > t0 + 0.4) da = t - t0;
    }
    frueh = Math.min(frueh, da);
    if (da > 3) spaet++;
    const G = runde(w.nr, { seed: saat, money: 50 });
    G.kg.press();
    G.step(KG.aus + 0.1);
    for (let i = 0; i < 400 && !G.kg.run?.pulls; i++) G.step(1 / 60, () => true, 1 / 60);
    if (G.kg.run.letzte.gut) sofort++;
  }
  ok(!sofort, `${wo(w)}: ${sofort} von 100 trafen, wenn man nur drauflosdrückt`);
  ok(frueh >= KG.los + 0.4 && !spaet, `${wo(w)}: Der erste gesuchte kommt schon nach ${frueh.toFixed(2)} s ans Loch (${spaet} erst nach mehr als 3 s)`);
}

// --- 5. Wie schwer -------------------------------------------------------------------------------------------------------------
/** So oft (0 … 1) schafft jemand die Wette w in n Runden bei so vielen Bildern je Sekunde. */
function quote(w, art, n, bilder = 60) {
  let g = 0;
  for (let saat = 1; saat <= n; saat++) {
    const H = runde(w.nr, { seed: saat, money: 100 });
    H.kg.press();
    const R = H.kg.run;
    const taste = spieler(H.kg, art, saat);
    for (let i = 0; i < 90 * bilder && R.ergebnis === null; i++) H.step(1 / bilder, taste, 1 / bilder);
    ok(R.ergebnis !== null, `${wo(w)}, ${art}, Saat ${saat}: Die Runde endet nie`);
    if (R.geschafft) g++;
  }
  return g / n;
}
const prozent = (q) => `${Math.round(100 * q)} %`.padStart(5);
const zeig = process.argv.includes('--zeig');
{
  // [mindestens, höchstens]: was sein muss, mit Luft für den Zufall (gemessen in 300 Runden: geübt 93 bis 100, ab und zu 62
  // bis 90, schwach 30 bis 68, blind bis 24, gehämmert bis 5 %)
  const SOLL = { geuebt: [0.8, 1], gelegentlich: [0.45, 0.98], schwach: [0.12, 0.85], blind: [0, 0.38], haemmern: [0, 0.15] };
  for (const w of KG_WETTEN) {
    const q = Object.fromEntries(Object.keys(SOLL).map((art) => [art, quote(w, art, 90)]));
    if (zeig) console.log(`  ${wo(w)}: ${Object.entries(q).map(([art, x]) => `${art} ${prozent(x)}`).join(' · ')}`);
    for (const [art, [von, bis]] of Object.entries(SOLL)) ok(q[art] >= von && q[art] <= bis, `${wo(w)}: ${art} schafft sie in ${prozent(q[art])} (gewollt ${prozent(von)} bis ${prozent(bis)})`);
    ok(q.geuebt > q.schwach && q.gelegentlich > Math.max(q.blind, q.haemmern) + 0.2, `${wo(w)}: Können lohnt sich nicht: ${JSON.stringify(q)}`);
  }
  // die leichteste zuerst, und jede einmal
  ok([...KG_FOLGE].sort().join() === KG_WETTEN.map((w) => w.nr).join(), `Reihenfolge ${KG_FOLGE}: nicht jede Wette einmal`);
}

// --- 6. Auch auf einem langsamen Gerät --------------------------------------------------------------------------------------------
for (const [bilder, soll] of [[30, 0.8], [15, 0.7], [10, 0.55]]) {
  for (const w of KG_WETTEN) {
    const q = quote(w, 'geuebt', 60, bilder);
    if (zeig) console.log(`  ${wo(w)}, ${bilder} Bilder je Sekunde: geübt ${prozent(q)}`);
    ok(q >= soll, `${wo(w)} mit ${bilder} Bildern je Sekunde: Wer übt, schafft sie nur in ${prozent(q)} (gewollt mindestens ${prozent(soll)})`);
  }
}

console.log(`drehscheibe-test: ${checks - fails}/${checks} Prüfungen bestanden`);
if (fails) process.exit(1);
