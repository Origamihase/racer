// Prüfstand „Am Kaugummiautomaten wird erklärt“ (der Eigentümer, 23.12.2026: „Bei der Szene für den Kaugummiautomaten wird
// leider nichts per Sprache erklärt“). Das echte Spiel mit der echten Warteschlange und hörbaren Stimmen auf der Spielzeit
// (lib/stimme.mjs): was gesprochen wird (game/automatenrede.js), wann, und dass die Runde darauf wartet.
//   1. Jede Wette, ohne Taste, mit Hupe und mit K: Wette, Annahme und Ausgang sind zu hören, jeder Satz zu Ende, es bleibt
//      Zeit zum Hupen, und niemand steht lange stumm da („Automaten TV läuft ziemlich lange, ohne, dass etwas passiert“)
//   2. Eine einzige Ziehung (Wette 1) beginnt erst, wenn man die Frage kennt
//   3. Erklärt wird jedes einmal je Stream; im Geschicklichkeitsspiel auch, wie es geht, mit Nachfrage und Countdown
//   4. Scambetrug, die leere Säule in Alsfeld, zwei auf einmal
//   5. Ohne hörbare Stimme läuft die Runde im alten Takt mit Untertiteln; eine langsame Stimme; Ende mitten in der Runde
//   6. Jede genannte Taste ist die des Geräts
//   7. Der Ausgang in Worten, die gesprochenen Fragen, die Belege
//   8. Das Bild dazu (scenes/kaugummi.js): Mini Adam bewegt den Mund, wenn er spricht, zeigt auf die Kammer, um die gewettet
//      wird, und keine Kamera hat seinen Kopf davor – an jedem Automaten, quer und hochkant
//   node tools/automatenrede-test.mjs
//   node tools/automatenrede-test.mjs --zeig [Ort] [hupt] [k] [Saat] [Tempo] [tv]   (nur ansehen: die Sätze jeder Wette mit Zeiten)
import { readFileSync } from 'node:fs';
import { makeStream, mulberry32, DRIVERS } from './stream-sim.mjs';
import { mitStimme } from './lib/stimme.mjs';
import { installDom } from './lib/fakedom.mjs';
import { Trip } from '../src/game/trip.js';
import { findPlace, townLen, spotIn } from '../src/map/graph.js';
import { postAt, PARK_STOP_AFTER } from '../src/map/parks.js';
import { autoTarget } from '../src/world/xxl/plan.js';
import { automatOf, automatenOrte, KAMMER } from '../src/world/xxl/kaugummi.js';
import { KG, KG_WETTEN, AUTOMATEN_TV } from '../src/game/kaugummi.js';
import { REDE, KG_REDE, ERKLAERT, bilanz } from '../src/game/automatenrede.js';
import { setKeyLayout, hinweisTaste } from '../src/ui/controls.js';
import { fillTemplate } from '../src/data.js';
import { fmtEuro, fmtCent } from '../src/util.js';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  console.log('  FEHLER: ' + msg);
};
const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const f1 = (x) => (x === null || x === undefined ? '–' : x.toFixed(1));
/** Wie die Stimme die Taste des Automaten nennt (die Belegung steht in input.js, ein Punkt heißt „Punkt“). */
const taste = (device = null) => {
  const k = hinweisTaste('kaugummi', device, true);
  return k === '.' ? 'Punkt' : k;
};
const mitTaste = (text) => fillTemplate(text, { k: taste() });

/** Der Automat im Ort name: { sec, a } (eine Reise, Saat 5, bis dorthin). */
function automatIn(name) {
  Math.random = mulberry32(5);
  const trip = new Trip({ rng: Math.random });
  const want = findPlace(name);
  trip.setTarget(want);
  for (let s = trip.s, i = 0; i < 200000; i++) {
    trip.update((s += 5), autoTarget(trip));
    const sec = trip.cur.sections.find((c) => c.kind === 'stadt' && c.place === want && !c.start);
    if (sec) return { sec, a: automatOf(sec) };
  }
  throw new Error(`Kein Automat in ${name}`);
}
const ORTE = Object.fromEntries(['Borken (Hessen)', 'Alsfeld', 'Gifhorn'].map((n) => [n, automatIn(n)]));

/**
 * f({ g, runde, lauf }) in einem Stream mit hörbaren Stimmen (tempo, stumm: lib/stimme.mjs). tv: Die erste Runde beginnt mit
 * „Automaten-TV?“ · device, touch: das Gerät des Spielers.
 * runde(nr, opts) spielt die Wette nr am Automaten in ort: hupt – ab so vielen Sekunden nach K wird im Angebot gehupt · k –
 * so viele Sekunden liegen zwischen zwei K beim Ziehen, kAb – ab da auch im Angebot · bild(R, t) nach jedem Bild · abbruch: so viele
 * Sekunden nach K endet der Stream. Ergebnis (Zeiten in Sekunden seit K): R (die Runde), phase { angebot, ziehen, fertig, ein },
 * muenzen, ende, saetze (was gesprochen wurde, auch 8 s danach), rand (Untertitel [{ t, wer, text }]).
 */
function stream({ seed = 3, tv = false, device, touch = false, tempo = 1, stumm = false } = {}, f) {
  const { chance } = AUTOMATEN_TV;
  AUTOMATEN_TV.chance = tv ? 1 : 0;
  try {
    return mitStimme(({ spricht, takt }) => {
      const S = makeStream({ seed, driver: { ...DRIVERS.mittel } });
      const g = S.game;
      const gesagt = spricht(g);
      const rand = [];
      for (const wer of ['studio', 'adam']) {
        const alt = g.ui[wer];
        g.ui[wer] = (text, dur, name) => (rand.push({ t: g.t, wer: wer === 'studio' ? 'Sprachstudio' : name || 'Mini Adam', text }), alt(text, dur, name));
      }
      const lauf = (sek) => {
        for (let i = 0; i < Math.max(1, Math.round(sek / S.DT)); i++) {
          S.step(S.DT);
          takt();
        }
      };
      g.device = device;
      g.touchUI = touch;
      g.world.hold = g.world.release = () => {};
      lauf(20);
      const runde = (nr, { ort = 'Borken (Hessen)', hupt = null, k = null, kAb = null, bild = () => {}, abbruch = null } = {}) => {
        const { sec, a } = ORTE[ort];
        const kg = g.kaugummi;
        for (let i = 0; i < 400 && (g.speech.busy || g.speech.queue.length || g.tv || g.charging || g.halt); i++) lauf(0.25);
        // (der Wagen steht, wie im Spiel: Sonst kam er mitten in der Runde am nächsten Brunnen an, und „Willkommen bei
        // BrunnenTV!“ brach sie ab. Rüttel-Probe mit der Verschiebung 17, 23.12.2026)
        const { cruise } = S.driver;
        S.driver.cruise = S.p.speed = 0;
        g.money = 100;
        kg.wettenFor = () => KG_WETTEN.filter((w) => w.nr === nr);
        const von = { gesagt: gesagt.length, rand: rand.length };
        const t0 = g.t;
        const R = kg.start({ a, sec });
        const phase = {};
        const muenzen = [];
        let letztesK = -Infinity;
        while (kg.run && g.t - t0 < 90) {
          const t = g.t - t0;
          if (abbruch !== null && t >= abbruch) g.end('quit');
          if (hupt !== null && R.phase === 'angebot' && t >= hupt) g.honk();
          if ((k !== null && R.phase === 'ziehen' && t - letztesK >= k) || (kAb !== null && R.phase === 'angebot' && t >= kAb)) {
            letztesK = t;
            kg.press();
          }
          lauf(S.DT);
          if (kg.run) bild(R, g.t - t0);
          if (R.phase !== 'aus') phase[R.phase] ??= g.t - t0;
          if (R.pulls > muenzen.length) muenzen.push(g.t - t0);
        }
        const ende = g.t - t0;
        S.driver.cruise = cruise;
        lauf(8);
        const saetze = gesagt.slice(von.gesagt).map((s) => ({ ...s, von: s.von - t0, bis: s.bis === null ? Infinity : s.bis - t0 }));
        return { R, phase, muenzen, ende, saetze, rand: rand.slice(von.rand).map((r) => ({ ...r, t: r.t - t0 })) };
      };
      return f({ S, g, runde, lauf, gesagt });
    }, { tempo, stumm });
  } finally {
    AUTOMATEN_TV.chance = chance;
  }
}

/** f() mit dem Wert w im Feld k von o. */
function mit(o, k, w, f) {
  const alt = o[k];
  o[k] = w;
  try {
    return f();
  } finally {
    o[k] = alt;
  }
}
/**
 * f(), und jede Ziehung bringt genau ein Stück. Kein Scambetrug: Jede Runde dauert, bis sie nach Zahl oder Zeit entschieden
 * ist. Und nie zwei auf einmal: Dazu sagt das Studio einen Satz, und die Hilfe kam erst nach ihm, 4,7 statt 3,5 s nach der
 * ersten Münze (Rüttel-Probe mit der Verschiebung 19, 23.12.2026).
 */
const jeEins = (f) => Object.values(KAMMER).reduce((g, k) => () => mit(k, 'scam', 0, g), () => mit(KG, 'doppelt', 0, f))();

if (process.argv[2] === '--zeig') {
  const [ort = 'Borken (Hessen)', hupt = '', k = '', seed = '3', tempo = '1', tv = ''] = process.argv.slice(3);
  stream({ seed: +seed, tempo: +tempo, tv: !!tv }, ({ runde }) => {
    for (const nr of [2, 5, 4, 1, 6, 3]) {
      if (!ORTE[ort].a.kammern.includes(KG_WETTEN.find((w) => w.nr === nr).kammer)) continue;
      const E = runde(nr, { ort, hupt: hupt ? +hupt : null, k: k ? +k : null });
      console.log(`\nWette ${nr}, ${ort}: ${E.R.ergebnis}, ${E.R.z.n} Ziehungen, ${E.R.z.scam} Scambetrug · Angebot ${f1(E.phase.angebot)}, Ziehen ${f1(E.phase.ziehen)}, erste Münze ${f1(E.muenzen[0])}, fertig ${f1(E.phase.fertig)}, ein ${f1(E.phase.ein)}, Ende ${f1(E.ende)}`);
      for (const s of E.saetze) console.log(`  ${f1(s.von).padStart(5)} bis ${f1(s.bis).padStart(5)}  ${s.voice.padEnd(14)} ${s.text}${s.ganz ? '' : '  (abgebrochen)'}`);
    }
  });
  process.exit(0);
}

const STIMMEN = new Set(['adam', 'schoennbrun', 'sprachstudio', 'sprachstudioM']);
const ohneStrich = (s) => s.replace(/_/g, ' ');
/** So kündigt das Studio die Wette der Runde R an: offen, von der Hupe angenommen, ohne Hupe schon gezogen. */
const wetteSatz = (R) => ohneStrich(fillTemplate(KG_REDE.wette, { name: R.name, betrag: fmtEuro(R.stake), frage: R.w.sag }));
const wetteSaetze = (R) => [wetteSatz(R), `Die Wette gilt: ${R.w.sag}`, `Der Chat wettet: ${R.w.sag}`];
/** So endet die Ansage des Ausgangs (davor steht, was herauskam: Abschnitt 7). */
const ausgangEnde = (R) => (R.accepted ? (R.ergebnis === 'ja' ? `: Wette gewonnen! ${ohneStrich(R.name)} zahlt ${fmtEuro(R.stake)}.` : ': Wette verloren.') : R.ergebnis === 'ja' ? ': Ja gewinnt!' : ': Nein gewinnt.');
/** Der Satz mit der Wette und der mit dem Ausgang einer Runde E (runde oben), oder undefined. */
const wetteIn = (E) => E.saetze.find((s) => wetteSaetze(E.R).includes(s.text));
const ausgangIn = (E) => E.saetze.find((s) => s.szene && s.text.endsWith(ausgangEnde(E.R)));

/** Was in jeder Runde gelten muss, wie auch immer sie gespielt wird. */
function pruefeRunde(E, wo) {
  const { R, phase, saetze, ende } = E;
  const drin = saetze.filter((s) => s.von < ende - 1e-6);
  ok(R.ergebnis && !Number.isNaN(ende) && ende < 60, `${wo}: Die Runde endet nicht (${f1(ende)} s)`);
  ok(drin.length && drin.every((s) => s.szene && STIMMEN.has(s.voice)), `${wo}: In der Runde spricht, wer nicht dazugehört: ${drin.filter((s) => !s.szene || !STIMMEN.has(s.voice)).map((s) => s.text).join(' | ')}`);
  ok(!saetze.some((s) => s.szene && s.von >= ende - 1e-6), `${wo}: Nach der Runde beginnt noch ein Satz von ihr: ${saetze.filter((s) => s.szene && s.von >= ende - 1e-6).map((s) => s.text).join(' | ')}`);
  ok(drin.every((s) => s.ganz), `${wo}: abgebrochen: ${drin.filter((s) => !s.ganz).map((s) => s.text).join(' | ')}`);
  ok(drin.length && drin[0].von < REDE.auf + 0.3, `${wo}: der erste Satz erst nach ${f1(drin[0]?.von)} s`);
  // jeder Satz steht auch als Untertitel da, mit dem Namen dessen, der ihn spricht, und beginnt mit ihm
  for (const s of drin) {
    const wer = s.voice.startsWith('sprachstudio') ? 'Sprachstudio' : s.voice === 'adam' ? 'Mini Adam' : 'Herr Schönnbrun';
    ok(E.rand.some((r) => r.wer === wer && ohneStrich(r.text) === s.text && Math.abs(r.t - s.von) < 0.06), `${wo}: ohne Untertitel „${s.text}“ (${wer})`);
  }
  // die Wette, einmal – oder, wer zu schnell war, hört die Frage vor der Antwort
  const wette = drin.filter((s) => wetteSaetze(R).includes(s.text));
  const nachgeholt = !!ausgangIn(E)?.text.startsWith(R.w.sag);
  ok(wette.length + nachgeholt === 1 && wette.every((s) => s.voice.startsWith('sprachstudio')), `${wo}: die Wette ist ${wette.length}-mal zu hören${nachgeholt ? ', und noch einmal beim Ausgang' : ''}`);
  if (wette.length) {
    const soll = wetteSaetze(R)[wette[0].von < phase.ziehen ? 0 : R.accepted ? 1 : 2];
    ok(wette[0].text === soll, `${wo}: „${wette[0].text}“ statt „${soll}“`);
  }
  // der Ausgang, als letzter Satz; Mini Adam steigt erst ein, wenn man ihn hört
  const aus = ausgangIn(E);
  ok(aus && aus === drin.at(-1), `${wo}: Der Ausgang (…${ausgangEnde(R)}) ist nicht der letzte Satz, sondern „${drin.at(-1)?.text}“`);
  if (aus) {
    ok(aus.voice.startsWith('sprachstudio') && aus.von >= phase.fertig - 0.05, `${wo}: der Ausgang schon bei ${f1(aus.von)} s, entschieden bei ${f1(phase.fertig)} s`);
    ok(phase.ein - aus.von > REDE.ausgang - 0.1, `${wo}: Mini Adam steigt ${f1(phase.ein - aus.von)} s nach Beginn der Ansage ein`);
  }
  ok(phase.ein - phase.fertig < KG.nachMax + 0.1, `${wo}: die Abrechnung dauert ${f1(phase.ein - phase.fertig)} s`);
}

// --- 1. Jede Wette, ohne Taste, mit Hupe, mit K -------------------------------------------------------------------------
{
  const zeiten = [];
  for (const [seed, tv] of [[3, false], [4, true], [5, false]]) {
    for (const art of ['ohne', 'hupe', 'K']) {
      stream({ seed, tv }, ({ runde }) => {
        for (const [i, w] of KG_WETTEN.entries()) {
          const wo = `Saat ${seed}, Wette ${w.nr}, ${art}`;
          // (die Hupe einmal gleich, einmal mitten in der Wette, einmal nach ihr; K beim Ziehen oder schon im Angebot)
          const opts = art === 'hupe' ? { hupt: [1.4, 5, 9][i % 3], k: w.mash ? 0.3 : null } : art === 'K' ? { k: 0.45, kAb: i % 2 ? 4 : null } : {};
          const E = runde(w.nr, opts);
          pruefeRunde(E, wo);
          const { phase, saetze, muenzen } = E;
          const imAngebot = saetze.filter((s) => s.von < phase.ziehen);
          if (art === 'ohne') {
            // das Angebot steht, bis alles dazu gesagt ist, und dann noch so lange, dass man hupen kann
            const still = phase.ziehen - Math.max(...imAngebot.map((s) => s.bis));
            ok(imAngebot.some((s) => s.text === wetteSatz(E.R)) && still > KG.antwort - 0.1 && still < KG.antwort + 0.6, `${wo}: zum Hupen bleiben ${f1(still)} s`);
            ok(phase.ziehen - phase.angebot < KG.angebotMax + 0.1, `${wo}: das Angebot steht ${f1(phase.ziehen - phase.angebot)} s`);
            // bis dahin ist nie länger als einen Atemzug Ruhe
            for (let j = 1; j < imAngebot.length; j++) ok(imAngebot[j].von - imAngebot[j - 1].bis < 0.6, `${wo}: ${f1(imAngebot[j].von - imAngebot[j - 1].bis)} s Stille vor „${imAngebot[j].text}“`);
            zeiten.push([i, muenzen[0]]);
          }
          if (opts.hupt) ok(Math.abs(phase.ziehen - Math.max(opts.hupt, phase.angebot)) < 0.1 && E.R.accepted, `${wo}: gehupt bei ${opts.hupt} s, gezogen ab ${f1(phase.ziehen)} s`);
          if (opts.kAb) ok(phase.ziehen < opts.kAb + 0.1 && !E.R.accepted, `${wo}: K bei ${opts.kAb} s, gezogen ab ${f1(phase.ziehen)} s`);
        }
      });
    }
  }
  const erste = zeiten.filter(([i]) => !i).map(([, t]) => t);
  const danach = zeiten.filter(([i]) => i).map(([, t]) => t);
  ok(Math.max(...erste) < 15 && Math.max(...danach) < 17, `erste Münze ohne Taste: in der ersten Runde nach ${f1(Math.max(...erste))} s, danach nach ${f1(Math.max(...danach))} s`);
  console.log(`  1. ${3 * 3 * 6} Runden: erste Münze ohne Taste nach ${f1(Math.min(...erste))} bis ${f1(Math.max(...erste))} s in der ersten Runde, danach ${f1(Math.min(...danach))} bis ${f1(Math.max(...danach))} s`);
}

// --- 2. Eine einzige Ziehung: erst die Frage, dann die Münze ------------------------------------------------------------
stream({ seed: 6 }, ({ runde }) => {
  for (const opts of [{}, { hupt: 1.3 }, { hupt: 4 }, { kAb: 1.4 }, { kAb: 1.4, k: 0.2 }]) {
    const E = runde(1, opts);
    const wo = `Wette 1 (${JSON.stringify(opts)})`;
    pruefeRunde(E, wo);
    const w = wetteIn(E);
    if (opts.k) {
      // zweimal K: Er zieht sofort, und die Frage steht vor der Antwort
      ok(E.muenzen[0] < 2 && ausgangIn(E)?.text.startsWith(`${E.R.w.sag} `), `${wo}: Münze bei ${f1(E.muenzen[0])} s, Ausgang „${ausgangIn(E)?.text}“`);
      continue;
    }
    ok(w && E.muenzen.length === 1 && E.muenzen[0] > w.bis - REDE.frage - 0.1, `${wo}: die Münze fällt bei ${f1(E.muenzen[0])} s, die Frage endet bei ${f1(w?.bis)} s`);
    ok(E.phase.fertig > w?.bis - 0.05, `${wo}: der Ausgang steht bei ${f1(E.phase.fertig)} s fest, vor dem Ende der Frage (${f1(w?.bis)} s)`);
    ok(E.muenzen[0] - E.phase.ziehen < KG.frageMax + 0.1, `${wo}: die Münze lässt ${f1(E.muenzen[0] - E.phase.ziehen)} s auf sich warten`);
  }
});

// --- 3. Erklärt wird jedes einmal je Stream; das Geschicklichkeitsspiel ---------------------------------------------------
{
  const touchText = (t) => /Knopf/.test(t);
  let alle = 0;
  for (const seed of [7, 8, 9]) {
    jeEins(() => stream({ seed }, ({ g, runde }) => {
      const runden = [2, 5, 4, 1, 6, 3, 2].map((nr) => runde(nr));
      const gesagt = runden.flatMap((E, i) => E.saetze.filter((s) => s.szene).map((s) => ({ ...s, i })));
      const mal = (text) => gesagt.filter((s) => s.text === text);
      // die Hupe beim ersten Mal, die Erklärungen je einmal
      ok(mal(KG_REDE.hupe).length === 1 && mal(KG_REDE.hupe)[0].i === 0, `Saat ${seed}: „${KG_REDE.hupe}“ ${mal(KG_REDE.hupe).length}-mal`);
      for (const e of ERKLAERT) {
        const text = mitTaste(e.text(runden[0].R));
        const n = mal(text).length;
        ok(n <= 1, `Saat ${seed}: „${text}“ ${n}-mal in einem Stream`);
        alle += n;
      }
      ok(mal('Ein Scambetrug liegt vor, wenn nach der Münze nichts herauskommt.')[0]?.i === 0, `Saat ${seed}: Bei der Wette um den Scambetrug sagt das Studio nicht, was das ist`);
      // der erste Satz: Ankunft, zweite Runde, nochmal
      const erster = runden.map((E) => E.saetze[0].text);
      ok(erster[0] === KG_REDE.ankunft && erster[1] === KG_REDE.nochmal[0] && erster.slice(2).every((t) => t === KG_REDE.nochmal[1]), `Saat ${seed}: die Runden beginnen mit ${erster.join(' | ')}`);
      // das Geschicklichkeitsspiel (Runde 2, niemand drückt K): wie es geht, die Nachfrage, der Countdown pünktlich
      const M = runden[1];
      const wann = (text) => M.saetze.find((s) => s.text === text)?.von;
      const t0 = M.muenzen[0];
      ok(wann(mitTaste(KG_REDE.mash)) < M.phase.ziehen, `Saat ${seed}: Wie das Geschicklichkeitsspiel geht, sagt niemand vorher`);
      ok(Math.abs(wann(mitTaste(KG_REDE.hilfe)) - t0 - REDE.hilfe) < 0.5, `Saat ${seed}: „${mitTaste(KG_REDE.hilfe)}“ bei ${f1(wann(mitTaste(KG_REDE.hilfe)) - t0)} s`);
      const { secs } = M.R.w;
      ok(Math.abs(wann(KG_REDE.letzte) - t0 - (secs - REDE.letzte)) < 0.6, `Saat ${seed}: „${KG_REDE.letzte}“ ${f1(secs - (wann(KG_REDE.letzte) - t0))} s vor dem Ende`);
      // ein neuer Stream erklärt wieder von vorn
      g.kaugummi.reset(1);
      ok(runde(4).saetze.some((s) => s.text === KG_REDE.hupe), `Saat ${seed}: Nach reset() erklärt niemand mehr, wie man die Wette annimmt`);
      ok(!gesagt.some((s) => touchText(s.text)), `Saat ${seed}: Am Rechner ist vom Knopf die Rede`);
    }));
  }
  ok(alle >= 3 * (ERKLAERT.length - 1), `Von je ${ERKLAERT.length} Erklärungen kamen in drei Streams mit sieben Runden nur ${alle} zu Wort`);
  // wer von selbst schnell K drückt, wird nicht ermahnt
  jeEins(() => stream({ seed: 4 }, ({ runde }) => {
    const E = runde(5, { hupt: 5, k: 0.3 });
    ok(!E.saetze.some((s) => /so schnell du kannst/.test(s.text)), 'Geschicklichkeitsspiel: „so schnell du kannst“, obwohl K gedrückt wird');
    ok(E.saetze.some((s) => s.text === KG_REDE.los) && E.saetze.some((s) => s.text === KG_REDE.gefuehl), 'Geschicklichkeitsspiel mit Hupe: Mini Adam legt nicht los');
  }));
}

// --- 4. Scambetrug, die leere Säule in Alsfeld, zwei auf einmal ------------------------------------------------------------
{
  const texte = (E) => E.saetze.filter((s) => s.szene).map((s) => s.text);
  for (const seed of [3, 4]) {
    // aus der Kammer kommt nie etwas: beim ersten Mal, doppelt, und was es gekostet hat
    mit(KAMMER.bunt, 'scam', 1, () => stream({ seed }, ({ runde }) => {
      const E = runde(4);
      pruefeRunde(E, `Saat ${seed}, nur Scambetrug`);
      const T = texte(E);
      for (const x of ['Scambetrug direkt beim ersten Mal, Partypeople!', 'Ein Scambetrug liegt vor, wenn nach der Münze nichts herauskommt.']) ok(T.includes(x), `Saat ${seed}, nur Scambetrug: „${x}“ fehlt (${T.join(' | ')})`);
      ok(T.at(-2) === `${fmtCent(E.R.kosten)} komplett verschenkt.`, `Saat ${seed}, nur Scambetrug: vor dem Ausgang „${T.at(-2)}“ (${E.R.kosten} €)`);
    }));
    mit(KG, 'doppelt', 1, () => mit(KAMMER.bunt, 'scam', 0, () => stream({ seed }, ({ runde }) => {
      const E = runde(4);
      ok(texte(E).includes(KG_REDE.doppelt), `Saat ${seed}: zwei auf einmal, und niemand sagt es (${texte(E).join(' | ')})`);
      const F = runde(1);
      pruefeRunde(F, `Saat ${seed}, Wette 1 mit zwei auf einmal`);
      ok(ausgangIn(F)?.text.startsWith('Zwei auf einmal, '), `Saat ${seed}: Wette 1 mit zwei auf einmal: „${ausgangIn(F)?.text}“`);
    })));
    // die rechte Säule in Alsfeld
    stream({ seed }, ({ runde }) => {
      const E = runde(6, { ort: 'Alsfeld' });
      pruefeRunde(E, `Saat ${seed}, Alsfeld`);
      const T = texte(E);
      ok(E.R.z.scam === E.R.z.n && T.includes(KG_REDE.leer[0]) && T.includes(KG_REDE.saeule), `Saat ${seed}, Alsfeld: Warum nichts kommt, sagt niemand (${T.join(' | ')})`);
      ok(!T.some((x) => x.includes('Scambetrugsautomat')), `Saat ${seed}, Alsfeld: Die kaputte Säule heißt Scambetrugsautomat`);
      const G = runde(2, { ort: 'Alsfeld' });
      pruefeRunde(G, `Saat ${seed}, Alsfeld, Wette 2`);
    });
    // (kommt gleich zu Beginn ein Scambetrug, erklärt das Studio ihn, und für den Ort bleibt keine Zeit mehr: 62 und 64)
    jeEins(() => stream({ seed }, ({ runde }) => {
      const T = [4, 3].flatMap((nr) => {
        const E = runde(nr, { ort: 'Gifhorn' });
        pruefeRunde(E, `Saat ${seed}, Gifhorn, Wette ${nr}`);
        return texte(E);
      });
      ok(T.includes('Ein Automat bei La Famila, wie im Februar 2022.'), `Saat ${seed}, Gifhorn: „La Famila“ fehlt (${T.join(' | ')})`);
    }));
  }
}

// --- 5. Ohne hörbare Stimme, mit langsamer Stimme, Ende mitten in der Runde ------------------------------------------------
{
  // stumm (das Gerät hat keine deutsche Stimme, oder Sprache aus, oder Lautstärke null): der alte Takt, die Untertitel stehen
  // trotzdem da
  const stumm = [
    ['ohne deutsche Stimme', { stumm: true }, () => {}],
    ['Sprachausgabe aus', {}, (g) => (g.speech.enabled = false)],
    ['Lautstärke null', {}, (g) => (g.speech.volume = 0)],
  ];
  for (const [wo, opt, aus] of stumm) {
    stream({ seed: 3, ...opt }, ({ g, runde }) => {
      aus(g);
      ok(!g.speech.hoerbar, `${wo}: gilt als hörbar`);
      for (const w of KG_WETTEN) {
        const E = runde(w.nr);
        ok(Math.abs(E.phase.ziehen - E.phase.angebot - KG.angebot) < 0.1, `${wo}, Wette ${w.nr}: das Angebot steht ${f1(E.phase.ziehen - E.phase.angebot)} s (${KG.angebot})`);
        ok(E.muenzen[0] - E.phase.ziehen < 0.1, `${wo}, Wette ${w.nr}: die erste Münze ${f1(E.muenzen[0] - E.phase.ziehen)} s nach dem Angebot`);
        ok(Math.abs(E.phase.ein - E.phase.fertig - KG.nach) < 0.1, `${wo}, Wette ${w.nr}: die Abrechnung dauert ${f1(E.phase.ein - E.phase.fertig)} s (${KG.nach})`);
        if (opt.stumm) ok(E.rand.some((r) => wetteSaetze(E.R).includes(ohneStrich(r.text))) || w.nr === 1, `${wo}, Wette ${w.nr}: kein Untertitel mit der Wette (${E.rand.map((r) => r.text).join(' | ')})`);
      }
    });
  }
  // eine Stimme, die ein gutes Drittel länger braucht als geschätzt: Alles bleibt in der Reihe, und die Runde wartet auf den
  // Ausgang – aber nie länger als …Max
  stream({ seed: 4, tempo: 1.35 }, ({ runde }) => {
    for (const nr of [2, 4, 5, 6, 1]) {
      const E = runde(nr);
      const wo = `langsame Stimme, Wette ${nr}`;
      ok(ausgangIn(E) && ausgangIn(E).von < E.phase.ein, `${wo}: der Ausgang ist nicht zu hören, bevor Mini Adam einsteigt`);
      ok(wetteIn(E)?.ganz && E.phase.ziehen - E.phase.angebot < KG.angebotMax + 0.1, `${wo}: das Angebot steht ${f1(E.phase.ziehen - E.phase.angebot)} s, die Wette ${wetteIn(E)?.ganz ? 'zu Ende' : 'nicht zu Ende'} gelesen`);
      const drin = E.saetze.filter((s) => s.von < E.ende);
      for (let j = 1; j < drin.length; j++) ok(drin[j].von >= drin[j - 1].bis - 0.05, `${wo}: „${drin[j].text}“ beginnt, bevor „${drin[j - 1].text}“ zu Ende ist`);
    }
  });
  // Stream beendet, in jeder Phase: Danach beginnt nichts mehr von der Runde, und der nächste Stream fängt von vorn an
  for (const abbruch of [0.2, 1, 3, 7, 12.5, 14, 18, 22]) {
    stream({ seed: 5 }, ({ g, runde }) => {
      const E = runde(4, { abbruch });
      const nachher = E.saetze.filter((s) => s.szene && s.von > abbruch + 0.1);
      ok(!nachher.length, `Stream nach ${abbruch} s beendet, danach noch: ${nachher.map((s) => s.text).join(' | ')}`);
      ok(!g.kaugummi.rede.satz && !g.kaugummi.rede.warten.length && !g.kaugummi.rede.mund, `Stream nach ${abbruch} s beendet: Es ist noch jemand dran`);
    });
  }
  // spricht beim Beginn noch jemand, wartet die Runde hinter ihm; der erste Satz entfällt, wenn gleich die Wette dran ist
  stream({ seed: 5 }, ({ g, runde, lauf }) => {
    // (eine Sekunde ist es still, sonst stünde der Satz noch in der Pause nach dem letzten an, wenn die Runde beginnt: 62)
    for (let still = 0; still < 1; still = g.speech.busy || g.speech.queue.length ? 0 : still + 0.25) lauf(0.25);
    const dazwischen = 'Treffen sich zwei Unterhosen. Fragt die eine: Warst du im Urlaub? Du bist so braun.';
    const kg = g.kaugummi;
    const start = kg.start.bind(kg);
    kg.start = (o) => {
      g.speech.say(dazwischen, 'kassandra', { ds: true });
      return start(o);
    };
    const E = runde(4);
    kg.start = start;
    const vor = E.saetze.find((s) => s.text === dazwischen);
    const w = wetteIn(E);
    ok(vor?.ganz && w && w.von >= vor.bis - 0.05 && w.von < vor.bis + 0.6, `hinter einer Durchsage (bis ${f1(vor?.bis)} s) kommt die Wette bei ${f1(w?.von)} s`);
    ok(w && E.phase.ziehen - w.bis > KG.antwort, 'hinter einer Durchsage bleibt keine Zeit zum Hupen');
    ok(!E.saetze.some((s) => s.text === KG_REDE.ankunft), `hinter einer Durchsage kommt „${KG_REDE.ankunft}“ noch nach ${f1(vor?.bis)} s`);
  });
}

// --- 6. Die Taste des Geräts --------------------------------------------------------------------------------------------------
{
  const satz = (E, muster) => E.saetze.filter((s) => s.szene && muster.test(s.text)).map((s) => s.text);
  // (\b hört vor einem Umlaut auf: Das K in „Kürbis hh wettet 5 €“ ist keine Taste)
  const muster = (woerter) => new RegExp(`(?<![\\p{L}\\d])(?:${woerter.join('|')})(?![\\p{L}\\d])`, 'u');
  const belegung = (zeichen) => new Map([...zeichen].map((z, i) => ['Key' + String.fromCharCode(65 + i), z]));
  const geraete = [
    ['Tastatur', {}, null],
    // (die Zeichen von Dvorak auf den Tasten A bis Z)
    ['Dvorak', {}, belegung("axje.uidchtnmbrl'poygk,qf;")],
    ['jede Taste ein Punkt', {}, belegung('.'.repeat(26))],
    ['Gamepad', { device: 'gamepad' }, null],
    ['Handy', { touch: true }, null],
  ].map(([wo, opt, layout]) => {
    setKeyLayout(layout);
    return { wo, opt, layout, wort: opt.touch ? 'Knopf' : taste(opt.device) };
  });
  const woerter = [...new Set(geraete.map((d) => d.wort))];
  ok(woerter.length >= 4, `Tasten: nur ${woerter.join(', ')}`);
  for (const { wo, opt, layout, wort } of geraete) {
    setKeyLayout(layout);
    jeEins(() => stream({ seed: 3, ...opt }, ({ runde }) => {
      const T = [5, 4].flatMap((nr) => satz(runde(nr), muster(woerter)));
      ok(T.length === 3, `${wo}: ${T.length} Sätze sagen, was zu drücken ist (${T.join(' | ')})`);
      ok(T.every((t) => woerter.every((w) => muster([w]).test(t) === (w === wort))), `${wo}: falsche Taste, erwartet ${wort}: ${T.join(' | ')}`);
    }));
  }
  setKeyLayout(null);
}

// --- 7. Der Ausgang in Worten, die gesprochenen Fragen, die Belege ------------------------------------------------------------
{
  const z = (n, scam, farben = {}, t = 0) => ({ n, scam, farben, t });
  for (const [nr, stand, soll, ding] of [
    [1, z(1, 0, { rot: 1 }), 'Ein roter Kaugummi', 'roter Kaugummi'],
    [1, z(1, 0, { blau: 1 }), 'Ein blauer Kaugummi', 'blauer Kaugummi'],
    [1, z(1, 1), 'Scambetrug', ''],
    [1, z(1, 0, { rot: 2 }), 'Zwei auf einmal, beide rot', 'roter Kaugummi'],
    [1, z(1, 0, { gelb: 2 }), 'Zwei auf einmal, aber kein roter', 'gelber Kaugummi'],
    [2, z(10, 0), 'Zehn Ziehungen, kein Scambetrug'],
    [2, z(3, 1), 'Scambetrug bei Ziehung 3'],
    [3, z(15, 0), 'Fünfzehn Ziehungen, kein Scambetrug'],
    [4, z(16, 0), 'Kein einziger weißer Kaugummi'],
    [4, z(17, 1, { weiss: 1, rot: 15 }), 'Nur ein weißer Kaugummi'],
    [4, z(20, 0, { weiss: 4 }), 'Nur vier weiße Kaugummis'],
    [4, z(12, 0, { weiss: 5 }), 'Fünf weiße Kaugummis'],
    [4, z(12, 0, { weiss: 6 }), 'Sechs weiße Kaugummis'],
    [5, z(30, 0, {}, 12.4), '30 Kaugummis in 13 Sekunden'],
    [5, z(19, 0, {}, 20.03), 'Nur 19 Kaugummis in 20 Sekunden'],
    [5, z(1, 0, {}, 20.03), 'Nur ein Kaugummi in 20 Sekunden'],
    [5, z(7, 1, {}, 5), 'Ein Scambetrug war dabei'],
    [6, z(9, 0), 'Kein einziges gelbes Glibber-Spielzeug'],
    [6, z(10, 0, { gelb: 1 }), 'Nur ein gelbes Glibber-Spielzeug'],
    [6, z(12, 0, { gelb: 3 }), 'Nur drei gelbe Glibber-Spielzeuge'],
    [6, z(8, 0, { gelb: 4 }), 'Vier gelbe Glibber-Spielzeuge'],
  ]) {
    const w = KG_WETTEN.find((x) => x.nr === nr);
    ok(bilanz(w, stand, ding) === soll, `Wette ${nr}, Stand ${JSON.stringify(stand)}: „${bilanz(w, stand, ding)}“ statt „${soll}“`);
    // … und die Wette ist bei diesem Stand wirklich entschieden: Die Ansage kommt nur dann
    ok(w.ja(stand) || (w.nein && w.nein(stand)) || stand.n >= w.n, `Wette ${nr}: Der Stand ${JSON.stringify(stand)} entscheidet nichts, die Prüfung ist leer`);
  }
  // die gesprochene Frage nennt dieselben Zahlen wie der Wortlaut am Rand
  const ZAHLEN = { 1: ['nächste', 'roter'], 2: ['Zehn', 'Scambetrug'], 3: ['Fünfzehn', 'Scambetrug'], 4: ['Zwanzig', 'fünf weiße'], 5: ['30 Kaugummis', '20 Sekunden', 'ohne Scambetrug'], 6: ['Zwölf', 'vier gelbe'] };
  const N = { Zehn: 10, Fünfzehn: 15, Zwanzig: 20, '30 Kaugummis': 30, Zwölf: 12 };
  for (const w of KG_WETTEN) {
    ok(w.sag.endsWith('?') && w.sag.length <= 60 && ZAHLEN[w.nr].every((x) => w.sag.includes(x)), `Wette ${w.nr}: gesprochen „${w.sag}“`);
    const n = N[ZAHLEN[w.nr][0]];
    ok(n === undefined || n === w.n, `Wette ${w.nr}: gesprochen ${n} Ziehungen, gespielt ${w.n}`);
    ok(!w.mash || w.sag.includes(`${w.secs} Sekunden`), `Wette ${w.nr}: gesprochen „${w.sag}“, die Frist sind ${w.secs} s`);
  }
  // Belege: Jeder Satz von Mini Adam steckt Wort für Wort (Auslassungen erlaubt) in einem Zitat aus dem Kopf der Datei, und
  // jedes Zitat dort hat eine Quelle mit Stelle
  const kopf = src('game/automatenrede.js').split('\nimport ')[0].split('\n').map((l) => l.replace(/^\/\/\s*/, '')).join(' ');
  const worte = (s) => s.toLowerCase().replace(/\{cent\}/g, '50').replace(/\{betrag\}/g, '50 cent').replace(/[^\p{L}\d]+/gu, ' ').trim().split(' ');
  const zitate = [...kopf.matchAll(/„([^“]+)“/g)].map((m) => worte(m[1]));
  const belegt = (s) => {
    const a = worte(s);
    return zitate.some((q) => q.reduce((i, w) => (w === a[i] ? i + 1 : i), 0) === a.length);
  };
  const { ankunft, nochmal, los, gefuehl, muenze, dreht, scamErste, scam, leer, verschenkt } = KG_REDE;
  const adam = [ankunft, ...nochmal, los, gefuehl, muenze, dreht, scamErste, ...scam, ...leer.filter(Boolean), verschenkt];
  for (const s of adam) ok(belegt(s), `ohne Beleg im Kopf von automatenrede.js: „${s}“`);
  ok(!belegt('Ich hole mir jetzt alle Kaugummis.'), 'die Prüfung der Belege findet nichts');
  for (const id of ['SCftwqZKT1U', 't0DozIeITSU', '24.03.2022']) ok(kopf.includes(id), `Quelle ${id} fehlt im Kopf von automatenrede.js`);
  // alles bleibt kurz genug, um es nebenbei zu hören, und nennt keine echte Marke
  const studio = [...ERKLAERT.flatMap((e) => [e.text({ a: { echt: 'gifhorn' } }), e.text({ a: { echt: 'dillich' } }), e.touch]), KG_REDE.mash, KG_REDE.mashTouch, KG_REDE.hupe, KG_REDE.hilfe, KG_REDE.hilfeTouch, KG_REDE.letzte, KG_REDE.saeule, KG_REDE.doppelt].filter(Boolean);
  for (const s of [...adam, ...studio]) ok(s.length <= 70 && !/famila/.test(s) && !/\bLeute\b/.test(s), `Satz: „${s}“`);
}

// --- 8. Das Bild dazu ---------------------------------------------------------------------------------------------------------
installDom();
const THREE = await import('three');
const { setSceneContext } = await import('../src/scenes/context.js');
const { kgRun, kgBegin, kgPlace, kgStop } = await import('../src/scenes/kaugummi.js');
const { setFov } = await import('../src/main/kameras.js');
const { buildAutomat, TEIL } = await import('../src/models/kaugummiautomat.js');
{
  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.25, 3000);
  const imAuto = new THREE.Group();
  const nix = () => {};
  /** Die Szene am Automaten A im Spiel g (sonst setzt main.js den Kontext). */
  const buehne = (g, A) => setSceneContext({ game: g, camera, setFov, view: 'drone', drone: {}, fxState: {}, audio: null, UP_AXIS: new THREE.Vector3(0, 1, 0), get worldT() { return g.t; }, xxl: { signs: { automat: () => A } }, tesla: { adam: { root: imAuto } }, updateCarMatrix: nix, placeDrone: nix, placeInterior: nix, cockpit: {} });
  const fenster = (w, h) => (globalThis.window = { ...globalThis.window, innerWidth: w, innerHeight: h });
  const kopf = () => kgRun.adam.root.getObjectByName('headMesh').getWorldPosition(new THREE.Vector3());
  /** Wo im Bild seine Augen beginnen (0: oberer Rand, 1: unterer). */
  const augen = () => {
    const box = new THREE.Box3().setFromObject(kgRun.adam.root.getObjectByName('eyes'));
    return 0.5 - box.getCenter(new THREE.Vector3()).setY(box.max.y).project(camera).y / 2;
  };

  // Jede Kammer jeder Bauart, um die gewettet wird, quer und hochkant: Beim Reden sieht man Mini Adam und das Fenster der
  // Kammer, beim Vorlesen auch, und nie steckt die Kamera in seinem Kopf (so war es beim Bau: der Kopf aufgeschnitten, die
  // Kammer dahinter). Auf dem Handy reicht die Wette am Rand hochkant bis auf 43 % der Höhe (gemessen bei 390 × 664 und
  // 390 × 844), darunter schaut er heraus.
  const bauart = new Map();
  for (const p of automatenOrte()) {
    const tl = townLen(p.pop);
    const at = postAt(p.i, tl, spotIn(tl));
    const a = automatOf({ kind: 'stadt', place: p.i, node: p.node, s0: 1000, s1: 1000 + tl, id: 'kg' + p.i, spotS: 1000 + spotIn(tl), postAt: at, postS: 1000 + at.halt - PARK_STOP_AFTER });
    for (const kind of a ? KG_WETTEN.map((w) => w.kammer) : []) {
      const col = a.defekt >= 0 && a.kammern[a.defekt] === kind ? a.defekt : a.kammern.indexOf(kind);
      if (col >= 0) bauart.set(`${a.kammern.length} Kammern zu ${a.w} m, Nr. ${col + 1}`, { a, col });
    }
  }
  ok(bauart.size >= 5, `nur ${bauart.size} Bauarten`);
  const ray = new THREE.Raycaster();
  const KOERPER = new Set(['headMesh', 'eyes', 'stache', 'jaw', 'torso', 'vest']);
  const rede = { liestWette: false, mund: false };
  const g = { t: 0, automat: null, over: null, kaugummi: { rede } };
  for (const [name, { a, col }] of bauart) {
    const A = buildAutomat(a);
    buehne(g, A);
    const k = A.kammer(col);
    /** Die vier Ecken des Fensters der Kammer: { im: im Bild, frei: nichts von Mini Adam davor }. */
    const ecken = () => [-1, 1].flatMap((sx) => [TEIL.win.y0, TEIL.win.y1].map((y) => {
      const p = new THREE.Vector3(k.x + sx * (a.w / 2 - TEIL.win.inset), k.y + y, k.front).applyMatrix4(A.group.matrixWorld);
      const weg = p.clone().sub(camera.position);
      ray.set(camera.position, weg.clone().normalize());
      ray.far = weg.length();
      const teile = [];
      kgRun.adam.root.traverse((o) => o.isMesh && o.visible && KOERPER.has(o.name) && teile.push(o));
      const q = p.project(camera);
      return { im: Math.max(Math.abs(q.x), Math.abs(q.y)) < 0.98 && q.z < 1, frei: !ray.intersectObjects(teile, false).length };
    }));
    for (const [format, w, h] of [['quer', 1600, 900], ['hochkant', 390, 844], ['hochkant im Browser', 390, 664]]) {
      const wo = `${name}, ${format}`;
      fenster(w, h);
      const R = (g.automat = { a, col, w: { nr: 4 }, phase: 'aus', phaseT: g.t, z: { scam: 0 }, cur: null });
      ok(kgBegin(R), `${wo}: Die Szene beginnt nicht`);
      let nah = Infinity;
      let sprung = 0;
      const vor = new THREE.Vector3();
      const lauf = (sek, phase, liest = false) => {
        if (R.phase !== phase) Object.assign(R, { phase, phaseT: g.t });
        rede.liestWette = liest;
        for (let i = 0; i < sek * 30; i++) {
          g.t += 1 / 30;
          vor.copy(camera.position);
          // (nach dem Schnitt aus der Sicht des Spielers, und außer beim ersten Bild einer Phase: Da darf geschnitten werden)
          const mitten = i > 0 && kgRun.adam.root.visible;
          kgPlace(1 / 30);
          A.group.updateMatrixWorld(true);
          camera.updateMatrixWorld(true);
          if (!kgRun.adam.root.visible) continue;
          nah = Math.min(nah, camera.position.distanceTo(kopf()));
          if (mitten) sprung = Math.max(sprung, camera.position.distanceTo(vor));
        }
      };
      lauf(KG.aus, 'aus');
      for (const [wann, liest] of [['beim Reden', false], ['beim Vorlesen der Wette', true], ['danach', false]]) {
        lauf(2.5, 'angebot', liest);
        const E = ecken();
        ok(E.every((e) => e.im), `${wo}: ${wann} ist das Fenster der Kammer nicht ganz im Bild`);
        ok(E.every((e) => e.frei), `${wo}: ${wann} steht Mini Adam vor dem Fenster der Kammer`);
        const K = kopf().project(camera);
        ok(Math.abs(K.x) < 0.85 && Math.abs(K.y) < 0.85, `${wo}: ${wann} ist Mini Adams Kopf nicht im Bild (${f1(K.x)}, ${f1(K.y)})`);
        if (h > w) ok(augen() > 0.45 && augen() < 0.6, `${wo}: ${wann} beginnen Mini Adams Augen auf ${f1(augen() * 100)} % der Höhe, darüber liegt die Wette`);
      }
      lauf(2, 'ziehen');
      lauf(3, 'fertig');
      ok(Math.abs(kopf().project(camera).x) < 0.85, `${wo}: Am Ende ist Mini Adams Kopf nicht im Bild`);
      ok(nah > 0.6, `${wo}: Die Kamera kommt Mini Adams Kopf bis auf ${nah.toFixed(2)} m nahe`);
      ok(sprung < 0.12, `${wo}: Die Kamera springt mitten in einer Einstellung um ${sprung.toFixed(2)} m`);
      g.automat = null;
      kgStop();
    }
    A.dispose();
  }

  // Echte Runden mit der Szene daneben: Mini Adam bewegt den Mund, wenn man ihn hört (auch in Herrn Schönnbruns Stimme), und nur
  // dann; er zeigt auf die Kammer, solange das Studio die Wette vorliest; er schaut in die Kamera, zum Ziehen zum Automaten
  const { adam } = kgRun;
  const { animate } = adam;
  let arg = null;
  adam.animate = (t, s) => ((arg = s), animate.call(adam, t, s));
  let bilder = 0;
  for (const [seed, tv, nr] of [[3, true, 2], [4, false, 4], [5, true, 5]]) {
    stream({ seed, tv }, ({ g: spiel, runde, gesagt }) => {
      const A = buildAutomat(ORTE['Borken (Hessen)'].a);
      buehne(spiel, A);
      fenster(1600, 900);
      const falsch = { mund: 0, zeigt: 0, blick: 0 };
      // (so lange, in Sekunden, zeigt, redet oder zieht er schon: Hand und Körper brauchen einen Moment)
      let seit = 0;
      let tat = '';
      const E = runde(nr, {
        bild: (R) => {
          if (!kgRun.on) kgBegin(R);
          arg = null;
          kgPlace(1 / 30);
          if (!arg) return;
          bilder++;
          const S = gesagt.at(-1);
          const dran = S && S.bis === null && S.szene ? S : null;
          if (!!arg.talk !== !!(dran && !dran.voice.startsWith('sprachstudio'))) falsch.mund++;
          const liest = R.phase === 'angebot' && !!dran && wetteSaetze(R).includes(dran.text);
          const tut = liest ? 'zeigt' : R.phase === 'ziehen' ? 'zieht' : 'redet';
          seit = tut === tat ? seit + 1 / 30 : 0;
          tat = tut;
          const hand = arg.reach2 ? arg.reach2.k : 0;
          if (seit > 0.5 && (liest ? hand < 0.99 : hand > 0)) falsch.zeigt++;
          // (1: Er schaut genau hin; 0: quer dazu)
          const { rotation, position } = adam.root;
          const zu = (x, z) => (Math.sin(rotation.y) * x + Math.cos(rotation.y) * z) / Math.hypot(x, z);
          if (tut === 'zieht' ? zu(0, -1) < 0.99 : tut === 'redet' && seit > 1 && zu(camera.position.x - position.x, camera.position.z - position.z) < 0.7) falsch.blick++;
        },
      });
      const wo = `Saat ${seed}, Wette ${nr}`;
      // (der Mund geht dem Ton je Satz höchstens ein Bild nach)
      ok(falsch.mund <= 2 * E.saetze.length, `${wo}: In ${falsch.mund} Bildern passt Mini Adams Mund nicht zu dem, was man hört`);
      ok(!falsch.zeigt, `${wo}: In ${falsch.zeigt} Bildern zeigt er nicht auf die Kammer, um die gewettet wird – oder zeigt ohne Grund`);
      ok(!falsch.blick, `${wo}: In ${falsch.blick} Bildern schaut er in die falsche Richtung`);
      kgStop();
    });
  }
  adam.animate = animate;
  ok(bilder > 1500, `nur ${bilder} Bilder der Szene geprüft`);
  console.log(`  8. ${bauart.size} Kammern verschiedener Bauart, quer und hochkant; ${bilder} Bilder in drei Runden`);
}

console.log(fails ? `automatenrede-test: ${fails} von ${checks} fehlgeschlagen` : `automatenrede-test: alles gut (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
