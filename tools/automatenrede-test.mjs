// Prüfstand „Am Kaugummiautomaten wird erklärt“ (der Eigentümer, 23.12.2026: „Bei der Szene für den Kaugummiautomaten wird
// leider nichts per Sprache erklärt“; am 24.12.2026 zu den Minispielen dort: „Sie sollten aber noch überarbeitet und besser
// erklärt werden.“). Das echte Spiel mit der echten Warteschlange und hörbaren Stimmen auf der Spielzeit (lib/stimme.mjs):
// was gesprochen wird (game/automatenrede.js), wann, und dass die Runde darauf wartet.
//   1. Jede Wette, beim ersten Mal und wenn man sie kennt, ohne Taste und mit einem Spieler: Bevor es losgeht, sind Ziel,
//      Kniff und Regel zu hören, jeder Satz zu Ende, und niemand steht lange stumm da („Automaten TV läuft ziemlich lange,
//      ohne, dass etwas passiert“)
//   2. Wer die Erklärung wegdrückt, spielt sofort
//   3. Erklärt wird jedes einmal je Stream; wer nicht drückt, hört noch einmal, wann; das Ende der Uhr wird angezählt
//   4. Tipps beim Zielen: zweimal zu früh, zweimal zu spät, einmal so und einmal so
//   5. Scambetrug, die leere Säule in Alsfeld, zwei auf einmal
//   6. Ohne hörbare Stimme läuft die Runde in ihrem Takt mit Untertiteln; eine langsame Stimme; Ende mitten in der Runde
//   7. Jede genannte Taste ist die des Geräts
//   8. Der Ausgang in Worten, was gesprochen wird, die Belege
//   9. Das Bild dazu (scenes/kaugummi.js): Mini Adam bewegt den Mund, wenn er spricht, zeigt auf die Kammer, um die gewettet
//      wird, steht neben der Tafel, und keine Kamera hat seinen Kopf davor – an jedem Automaten, quer und hochkant
//   node tools/automatenrede-test.mjs
//   node tools/automatenrede-test.mjs --zeig [Ort] [Spieler] [bekannt] [Saat] [Tempo] [tv]   (nur ansehen: die Sätze jeder
//     Wette mit Zeiten; Spieler: ohne, geuebt, gelegentlich, schwach, blind, haemmern)
import { readFileSync } from 'node:fs';
import { makeStream, mulberry32, DRIVERS } from './stream-sim.mjs';
import { mitStimme } from './lib/stimme.mjs';
import { automatIn, spieler } from './lib/kaugummirunde.mjs';
import { installDom } from './lib/fakedom.mjs';
import { townLen, spotIn } from '../src/map/graph.js';
import { postAt, PARK_STOP_AFTER } from '../src/map/parks.js';
import { automatOf, automatenOrte } from '../src/world/xxl/kaugummi.js';
import { KG, KG_WETTEN, AUTOMATEN_TV, heftOf } from '../src/game/kaugummi.js';
import { KG_KAPUTT } from '../src/game/kaugummiwetten.js';
import { Drehscheibe, SCHEIBE } from '../src/game/drehscheibe.js';
import { REDE, KG_REDE, ERKLAERT, bilanz } from '../src/game/automatenrede.js';
import { setKeyLayout, hinweisTaste } from '../src/ui/controls.js';
import { tafelFrei } from '../src/ui/sicht.js';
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
const ORTE = Object.fromEntries(['Borken (Hessen)', 'Alsfeld', 'Gifhorn'].map((n) => [n, automatIn(n)]));

/**
 * f({ g, runde, lauf }) in einem Stream mit hörbaren Stimmen (tempo, stumm: lib/stimme.mjs). tv: Die erste Runde beginnt mit
 * „Automaten-TV?“ · device, touch: das Gerät des Spielers.
 * runde(nr, opts) spielt die Wette nr am Automaten in ort (in Alsfeld ist die zweite die um die kaputte Säule): bekannt –
 * man hat sie schon einmal gespielt · art – so gut spielt jemand (lib/kaugummirunde.mjs; er überspringt die Erklärung) · ab –
 * erst so viele Sekunden nach K drückt jemand, bis es losgeht · taste(t, R) – beim Ziehen: Drückt jemand in diesem Bild? ·
 * bild(R, t) nach jedem Bild · abbruch: so viele Sekunden nach K endet der Stream. Ergebnis (Zeiten in Sekunden seit K): R
 * (die Runde), phase { angebot, ziehen, fertig, ein }, muenzen, ende, saetze (was gesprochen wurde, auch 8 s danach), rand
 * (Untertitel [{ t, wer, text }]).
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
      const runde = (nr, { ort = 'Borken (Hessen)', bekannt = false, art = null, ab = null, taste: druck = null, bild = () => {}, abbruch = null } = {}) => {
        const { sec, a } = ORTE[ort];
        const kg = g.kaugummi;
        for (let i = 0; i < 400 && (g.speech.busy || g.speech.queue.length || g.tv || g.charging || g.halt); i++) lauf(0.25);
        // (der Wagen steht, wie im Spiel: Sonst kam er mitten in der Runde am nächsten Brunnen an, und „Willkommen bei
        // BrunnenTV!“ brach sie ab. Rüttel-Probe mit der Verschiebung 17, 23.12.2026)
        const { cruise } = S.driver;
        S.driver.cruise = S.p.speed = 0;
        g.money = 100;
        const w = nr === 2 && ort === 'Alsfeld' ? KG_KAPUTT : KG_WETTEN.find((x) => x.nr === nr);
        kg.wettenFor = () => [w];
        g.save ||= {};
        heftOf(g.save).v = bekannt ? { [w.kaputt ? 'alsfeld' : nr]: 1 } : {};
        const von = { gesagt: gesagt.length, rand: rand.length };
        const t0 = g.t;
        const R = kg.start({ a, sec });
        const wer = art && spieler(kg, art, seed + nr);
        const phase = {};
        const muenzen = [];
        while (kg.run && g.t - t0 < 90) {
          const t = g.t - t0;
          if (abbruch !== null && t >= abbruch) g.end('quit');
          if (R.phase === 'angebot' ? (ab !== null && t >= ab) || (wer && ab === null && wer(g.t, S.DT)) : R.phase === 'ziehen' && (wer ? wer(g.t, S.DT) : druck?.(g.t, R))) kg.press();
          lauf(S.DT);
          if (kg.run) bild(R, g.t - t0);
          if (R.phase !== 'aus') phase[R.phase] ??= g.t - t0;
          if (R.pulls > muenzen.length) muenzen.push(g.t - t0);
        }
        const ende = g.t - t0;
        S.driver.cruise = cruise;
        lauf(8);
        const saetze = gesagt.slice(von.gesagt).map((s) => ({ ...s, von: s.von - t0, bis: s.bis === null ? Infinity : s.bis - t0 }));
        return { R, phase, muenzen, ende, saetze, bekannt, rand: rand.slice(von.rand).map((r) => ({ ...r, t: r.t - t0 })) };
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
/** f(), und nie kommen zwei auf einmal: Dazu sagt das Studio einen Satz, und andere rücken dahinter. */
const jeEins = (f) => mit(KG, 'doppelt', 0, f);

if (process.argv[2] === '--zeig') {
  const [ort = 'Borken (Hessen)', art = 'ohne', bekannt = '', seed = '3', tempo = '1', tv = ''] = process.argv.slice(3);
  stream({ seed: +seed, tempo: +tempo, tv: !!tv }, ({ runde }) => {
    for (const nr of [2, 5, 4, 1, 6, 3]) {
      if (!ORTE[ort].a.kammern.includes(KG_WETTEN.find((w) => w.nr === nr).kammer)) continue;
      const E = runde(nr, { ort, art: art === 'ohne' ? null : art, bekannt: !!bekannt && bekannt !== '0' });
      console.log(`\nWette ${nr}, ${ort}: ${E.R.geschafft ? 'geschafft' : 'nicht geschafft'}, ${E.R.z.n} Ziehungen, ${E.R.z.scam} Scambetrug · Angebot ${f1(E.phase.angebot)}, Ziehen ${f1(E.phase.ziehen)}, erste Münze ${f1(E.muenzen[0])}, fertig ${f1(E.phase.fertig)}, ein ${f1(E.phase.ein)}, Ende ${f1(E.ende)}`);
      for (const s of E.saetze) console.log(`  ${f1(s.von).padStart(5)} bis ${f1(s.bis).padStart(5)}  ${s.voice.padEnd(14)} ${s.text}${s.ganz ? '' : '  (abgebrochen)'}`);
    }
  });
  process.exit(0);
}

const STIMMEN = new Set(['adam', 'schoennbrun', 'sprachstudio', 'sprachstudioM']);
/** Was das Studio zur Wette der Runde R sagt: mit dem Kniff (beim ersten Mal, vor dem Start) oder nur das Ziel. */
const wetteLang = (R) => fillTemplate(KG_REDE.wette, { betrag: fmtEuro(R.stake), sag: `${R.w.ziel} ${R.w.sag}` });
const wetteKurz = (R) => fillTemplate(KG_REDE.wette, { betrag: fmtEuro(R.stake), sag: R.w.ziel });
const regelSatz = (R, druck = `Drück ${taste()}`) => fillTemplate(R.w.regel, { druck });
const ausgangSatz = (R) => fillTemplate(R.geschafft ? KG_REDE.gewonnen : KG_REDE.verloren, { bilanz: R.bilanz, name: R.name, betrag: fmtEuro(R.stake) });
/** Der Satz mit der Wette und der mit dem Ausgang einer Runde E (runde oben), oder undefined. */
const wetteIn = (E) => E.saetze.find((s) => s.text === wetteLang(E.R) || s.text === wetteKurz(E.R));
const ausgangIn = (E) => E.saetze.find((s) => s.szene && s.text === ausgangSatz(E.R));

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
    ok(E.rand.some((r) => r.wer === wer && r.text === s.text && Math.abs(r.t - s.von) < 0.06), `${wo}: ohne Untertitel „${s.text}“ (${wer})`);
  }
  // die Wette, höchstens einmal: vor dem Start mit dem Kniff, wenn man sie noch nicht kennt, danach nur das Ziel; und
  // überspringt jemand die Erklärung, kommt die Regel nicht hinterher
  const wette = drin.filter((s) => s.text === wetteLang(R) || s.text === wetteKurz(R));
  const vorher = (s) => s.von < phase.ziehen;
  ok(wette.length <= 1 && wette.every((s) => s.voice.startsWith('sprachstudio') && s.text === (vorher(s) && !E.bekannt ? wetteLang(R) : wetteKurz(R))), `${wo}: die Wette: ${wette.map((s) => s.text).join(' | ')}`);
  const regel = drin.filter((s) => s.text === regelSatz(R));
  ok(regel.filter(vorher).length <= (E.bekannt ? 0 : 1) && regel.filter((s) => !vorher(s)).length <= 1, `${wo}: die Regel ist ${regel.length}-mal zu hören`);
  // der Ausgang, als letzter Satz; Mini Adam steigt erst ein, wenn man ihn hört
  const aus = ausgangIn(E);
  ok(aus && aus === drin.at(-1), `${wo}: Der Ausgang („${ausgangSatz(R)}“) ist nicht der letzte Satz, sondern „${drin.at(-1)?.text}“`);
  if (aus) {
    ok(aus.voice.startsWith('sprachstudio') && aus.von >= phase.fertig - 0.05, `${wo}: der Ausgang schon bei ${f1(aus.von)} s, entschieden bei ${f1(phase.fertig)} s`);
    ok(phase.ein - aus.von > REDE.ausgang - 0.1, `${wo}: Mini Adam steigt ${f1(phase.ein - aus.von)} s nach Beginn der Ansage ein`);
  }
  ok(phase.ein - phase.fertig < KG.nachMax + 0.1, `${wo}: der Ausgang dauert ${f1(phase.ein - phase.fertig)} s`);
}

// --- 1. Jede Wette, beim ersten Mal und wenn man sie kennt, ohne Taste und mit einem Spieler ---------------------------
{
  const zeiten = { neu: [], bekannt: [] };
  for (const [seed, tv] of [[3, false], [4, true], [5, false]]) {
    for (const bekannt of [false, true]) {
      for (const art of [null, 'gelegentlich']) {
        stream({ seed, tv }, ({ runde }) => {
          for (const w of KG_WETTEN) {
            const wo = `Saat ${seed}, Wette ${w.nr}${bekannt ? ', bekannt' : ''}, ${art || 'ohne Taste'}`;
            // (der Spieler hört sich die Erklärung an: Er drückt erst, wenn es losgegangen ist)
            const E = runde(w.nr, { bekannt, art, ab: art ? 60 : null });
            pruefeRunde(E, wo);
            const { phase, saetze } = E;
            // Bevor es losgeht, ist alles gesagt: worum es geht, beim ersten Mal auch der Kniff und wann man drückt
            const davor = saetze.filter((s) => s.von < phase.ziehen);
            ok(davor.some((s) => s.text === (bekannt ? wetteKurz(E.R) : wetteLang(E.R))) && davor.some((s) => s.text === regelSatz(E.R)) === !bekannt, `${wo}: vor dem Start zu hören: ${davor.map((s) => s.text).join(' | ')}`);
            const still = phase.ziehen - Math.max(...davor.map((s) => s.bis));
            const kurz = phase.ziehen - phase.angebot < (bekannt ? KG.bekannt : KG.angebot) + 0.1;
            ok(still > KG.gelesen - 0.1 && (still < KG.gelesen + 0.6 || kurz), `${wo}: Los geht es ${f1(still)} s nach dem letzten Satz`);
            ok(phase.ziehen - phase.angebot < KG.angebotMax + 0.1, `${wo}: die Erklärung dauert ${f1(phase.ziehen - phase.angebot)} s`);
            // bis dahin ist nie länger als einen Atemzug Ruhe
            for (let j = 1; j < davor.length; j++) ok(davor[j].von - davor[j - 1].bis < 0.6, `${wo}: ${f1(davor[j].von - davor[j - 1].bis)} s Stille vor „${davor[j].text}“`);
            zeiten[bekannt ? 'bekannt' : 'neu'].push(phase.ziehen);
          }
        });
      }
    }
  }
  const von = (L) => `${f1(Math.min(...L))} bis ${f1(Math.max(...L))} s`;
  // (17.12.2026: „Automaten TV läuft ziemlich lange, ohne, dass etwas passiert“ – seitdem macht die Tafel in dieser Zeit vor,
  // wie es geht; kennt man die Wette, geht es doppelt so schnell)
  ok(Math.max(...zeiten.neu) < 17 && Math.max(...zeiten.bekannt) < 10.5, `bis zum Start: beim ersten Mal ${von(zeiten.neu)}, danach ${von(zeiten.bekannt)}`);
  console.log(`  1. ${zeiten.neu.length + zeiten.bekannt.length} Runden: von K bis zum Start beim ersten Mal ${von(zeiten.neu)}, bei einer bekannten Wette ${von(zeiten.bekannt)}`);
}

// --- 2. Wer die Erklärung wegdrückt, spielt sofort -----------------------------------------------------------------------
stream({ seed: 6 }, ({ runde }) => {
  for (const w of KG_WETTEN) {
    for (const ab of [0, 3, 7]) {
      const E = runde(w.nr, { art: 'gelegentlich', ab });
      const wo = `Wette ${w.nr}, nach ${ab} s weggedrückt`;
      pruefeRunde(E, wo);
      ok(Math.abs(E.phase.ziehen - Math.max(ab, E.phase.angebot)) < 0.1, `${wo}: Es geht erst nach ${f1(E.phase.ziehen)} s los`);
      // (worum es geht, sagt das Studio auch dann noch, außer es ist schon entschieden)
      const ws = wetteIn(E);
      ok(ws || E.phase.fertig - E.phase.ziehen < 6, `${wo}: Worum es geht, sagt niemand (${E.saetze.map((s) => s.text).join(' | ')})`);
    }
  }
});

// --- 3. Erklärt wird jedes einmal je Stream; wer nicht drückt, hört noch einmal, wann; das Ende der Uhr -----------------------
{
  let alle = 0;
  for (const seed of [7, 8, 9]) {
    jeEins(() => stream({ seed }, ({ g, runde }) => {
      // (niemand drückt)
      const runden = [2, 5, 4, 1, 6, 3, 2].map((nr) => runde(nr));
      const gesagt = runden.flatMap((E, i) => E.saetze.filter((s) => s.szene).map((s) => ({ ...s, i })));
      const mal = (text) => gesagt.filter((s) => s.text === text);
      for (const e of ERKLAERT) {
        const n = runden.reduce((k, E) => Math.max(k, mal(e.text(E.R)).length), 0);
        ok(n <= 1, `Saat ${seed}: „${e.text(runden[0].R)}“ ${n}-mal in einem Stream`);
        alle += n;
      }
      ok(mal('Ein Scambetrug liegt vor, wenn nach der Münze nichts herauskommt.')[0]?.i === 0, `Saat ${seed}: Bei der Wette um den Scambetrug sagt das Studio nicht, was das ist`);
      // der erste Satz: Ankunft, zweite Runde, nochmal
      const erster = runden.map((E) => E.saetze[0].text);
      ok(erster[0] === KG_REDE.ankunft && erster[1] === KG_REDE.nochmal[0] && erster.slice(2).every((t) => t === KG_REDE.nochmal[1]), `Saat ${seed}: die Runden beginnen mit ${erster.join(' | ')}`);
      for (const E of runden) {
        const { w } = E.R;
        const wo = `Saat ${seed}, Wette ${w.nr}, niemand drückt`;
        const drin = E.saetze.filter((s) => s.von >= E.phase.ziehen);
        const hilfe = drin.filter((s) => s.text === regelSatz(E.R));
        // (nur, wenn es nicht gleich entschieden ist, wie bei einer einzigen Ziehung)
        if (E.phase.fertig - E.muenzen[0] > REDE.rat) ok(hilfe.length === 1 && hilfe[0].von - E.muenzen[0] < REDE.rat + 0.1, `${wo}: Wann man drückt, sagt das Studio ${hilfe.length}-mal, ${f1(hilfe[0]?.von - E.muenzen[0])} s nach der ersten Münze`);
        const letzte = drin.filter((s) => s.text === KG_REDE.letzte);
        ok(letzte.length <= (w.secs ? 1 : 0), `${wo}: „${KG_REDE.letzte}“ ${letzte.length}-mal`);
        for (const s of letzte) {
          const vorher = w.secs - (s.von - (w.abDruck ? E.muenzen[0] : E.phase.ziehen + KG.los));
          ok(vorher > REDE.letzte - 1.2 && vorher < REDE.letzte + 0.1, `${wo}: „${KG_REDE.letzte}“ ${f1(vorher)} s vor dem Ende`);
        }
        if (w.nr === 5 && !E.R.z.scam) ok(letzte.length === 1, `${wo}: Das Ende der Uhr zählt niemand an`);
      }
      // ein neuer Stream erklärt wieder von vorn
      g.kaugummi.reset(1);
      ok(runde(2).saetze.some((s) => /^Ein Scambetrug liegt vor/.test(s.text)), `Saat ${seed}: Nach reset() erklärt niemand mehr, was ein Scambetrug ist`);
      ok(!gesagt.some((s) => /Tippe/.test(s.text)), `Saat ${seed}: Am Rechner ist vom Tippen die Rede`);
    }));
  }
  ok(alle >= 3 * (ERKLAERT.length - 1), `Von je ${ERKLAERT.length} Erklärungen kamen in drei Streams mit sieben Runden nur ${alle} zu Wort`);
  // wer selbst drückt, wird nicht belehrt
  stream({ seed: 4 }, ({ runde }) => {
    for (const nr of [4, 5]) {
      const E = runde(nr, { art: 'geuebt', ab: 60 });
      const drin = E.saetze.filter((s) => s.von >= E.phase.ziehen);
      ok(!drin.some((s) => s.text === regelSatz(E.R) || s.text === KG_REDE.langsam), `Wette ${nr}: Das Studio erklärt noch einmal, wann man drückt, obwohl jemand spielt`);
    }
  });
}

// --- 4. Tipps beim Zielen --------------------------------------------------------------------------------------------------
{
  /** Drückt auf das nächste gesuchte Fach, immer um folge[i] Fächer daneben (minus: zu früh, 0: genau). */
  const daneben = (folge) => {
    let zug = -1;
    let ziel = null;
    return (t, R) => {
      const { S } = R;
      if (zug !== R.pulls) {
        zug = R.pulls;
        ziel = null;
      }
      if (!S.bereit(t)) return false;
      const x = S.lage(t - SCHEIBE.vorlauf) + S.rutsch;
      const ab = folge[R.pulls % folge.length];
      if (ziel === null) for (let j = Math.ceil(x - ab); j <= S.oben; j++) if (S.gut(j) && ziel === null) ziel = j;
      return ziel !== null && x >= ziel + ab;
    };
  };
  for (const seed of [3, 4, 5]) {
    for (const nr of [4, 6]) {
      for (const [ab, richtig, falsch] of [[-1.2, KG_REDE.frueh, KG_REDE.spaet], [1.2, KG_REDE.spaet, KG_REDE.frueh]]) {
        stream({ seed }, ({ runde }) => {
          const E = runde(nr, { ab: 60, taste: daneben([ab]) });
          const wo = `Saat ${seed}, Wette ${nr}, immer ${ab} Fächer daneben`;
          pruefeRunde(E, wo);
          const mal = (text) => E.saetze.filter((s) => s.text === text);
          ok(E.R.z.n >= 2 && mal(richtig).length >= 1 && !mal(falsch).length, `${wo}: „${richtig}“ ${mal(richtig).length}-mal, „${falsch}“ ${mal(falsch).length}-mal in ${E.R.z.n} Ziehungen`);
          ok(mal(richtig)[0]?.von > E.muenzen[1] - 0.05, `${wo}: Der Tipp kommt schon nach der ersten Ziehung`);
        });
      }
      // einmal so und einmal so: Mini Adams Rechnung aus Orlando, einmal je Stream
      stream({ seed }, ({ runde }) => {
        const saetze = [0, 1].flatMap(() => runde(nr, { ab: 60, taste: daneben([-1.2, 1.2]) }).saetze);
        ok(saetze.filter((s) => s.text === KG_REDE.beides && s.voice === 'adam').length === 1, `Saat ${seed}, Wette ${nr}, einmal zu früh, einmal zu spät: „${KG_REDE.beides}“ ${saetze.filter((s) => s.text === KG_REDE.beides).length}-mal`);
        ok(!saetze.some((s) => s.text === KG_REDE.frueh || s.text === KG_REDE.spaet), `Saat ${seed}, Wette ${nr}: Ein Tipp, obwohl es abwechselnd schiefgeht`);
      });
      // wer trifft, braucht keinen
      stream({ seed }, ({ runde }) => {
        const E = runde(nr, { ab: 0, taste: daneben([0]) });
        ok(E.R.geschafft && !E.saetze.some((s) => [KG_REDE.frueh, KG_REDE.spaet, KG_REDE.beides].includes(s.text)), `Saat ${seed}, Wette ${nr}: ${E.R.geschafft ? 'Ein Tipp, obwohl alles trifft' : 'genau gedrückt und nicht geschafft'}`);
      });
    }
  }
}

// --- 5. Scambetrug, die leere Säule in Alsfeld, zwei auf einmal ------------------------------------------------------------
{
  const texte = (E) => E.saetze.filter((s) => s.szene).map((s) => s.text);
  /** Drückt nur, wenn über dem Loch nichts liegt. */
  const insLeere = (t, { S }) => {
    const x = S.lage(t - SCHEIBE.vorlauf);
    const i = Math.round(x);
    return S.bereit(t) && i > S.genommen && Math.abs(x - i) < 0.3 && S.fach[((i % SCHEIBE.n) + SCHEIBE.n) % SCHEIBE.n] === null;
  };
  for (const seed of [3, 4]) {
    // immer ins Leere: beim ersten Mal, doppelt, und was es gekostet hat
    stream({ seed }, ({ runde }) => {
      const E = runde(4, { ab: 60, taste: insLeere });
      const wo = `Saat ${seed}, immer ins Leere`;
      pruefeRunde(E, wo);
      const T = texte(E);
      ok(E.R.z.scam === E.R.z.n && E.R.z.n >= 2, `${wo}: ${E.R.z.scam} Scambetrug in ${E.R.z.n} Ziehungen`);
      ok(!T.some((x) => [KG_REDE.frueh, KG_REDE.spaet, KG_REDE.beides].includes(x)), `${wo}: Bei leeren Fächern kommt ein Tipp zum Zeitpunkt des Drückens`);
      ok(T.includes(KG_REDE.scamErste) && T.some((x) => KG_REDE.scam.slice(1).includes(x)), `${wo}: Mini Adam sagt dazu „${T.join(' | ')}“`);
    });
    // verloren, ohne dass ein Scambetrug schuld war: jedes Mal eine andere Zeile, eine nennt, was es gekostet hat
    stream({ seed }, ({ runde }) => {
      const nr = [4, 6, 4, 6, 4].map((x) => runde(x)).flatMap((E) => {
        const V = KG_REDE.verpasst.map((v) => fillTemplate(v, { betrag: fmtCent(E.R.kosten) }));
        return texte(E).map((x) => V.indexOf(x)).filter((i) => i >= 0);
      });
      ok(nr.length >= 2 && nr.every((x, i) => x !== nr[i - 1]), `Saat ${seed}, fünfmal verloren: die Zeilen ${nr}`);
    });
    // der eine Scambetrug, der die Wette entscheidet
    stream({ seed }, ({ runde }) => {
      const E = runde(5, { ab: 60, taste: insLeere });
      pruefeRunde(E, `Saat ${seed}, Wette 5 ins Leere`);
      ok(!E.R.geschafft && E.R.z.n === 1 && texte(E).includes(KG_REDE.scamErste), `Saat ${seed}: Wette 5 ins Leere: ${E.R.z.n} Ziehungen, ${texte(E).join(' | ')}`);
    });
    mit(KG, 'doppelt', 1, () => stream({ seed }, ({ runde }) => {
      const E = runde(4, { art: 'geuebt', ab: 60 });
      ok(texte(E).includes(KG_REDE.doppelt), `Saat ${seed}: zwei auf einmal, und niemand sagt es (${texte(E).join(' | ')})`);
      const F = runde(1, { art: 'geuebt', ab: 60 });
      pruefeRunde(F, `Saat ${seed}, Wette 1 mit zwei auf einmal`);
      ok(ausgangIn(F)?.text.startsWith('Zwei auf einmal, '), `Saat ${seed}: Wette 1 mit zwei auf einmal: „${ausgangIn(F)?.text}“`);
    }));
    // die rechte Säule in Alsfeld: Dort ist der Scambetrug das Ziel
    stream({ seed }, ({ runde }) => {
      const E = runde(2, { ort: 'Alsfeld' });
      pruefeRunde(E, `Saat ${seed}, Alsfeld`);
      const T = texte(E);
      ok(E.R.w === KG_KAPUTT && E.R.geschafft && T.includes(KG_REDE.leer) && T.some((x) => /rechte Säule ist kaputt/.test(x)), `Saat ${seed}, Alsfeld: Warum nichts kommt, sagt niemand (${T.join(' | ')})`);
      ok(!T.some((x) => x.includes('Scambetrugsautomat')), `Saat ${seed}, Alsfeld: Die kaputte Säule heißt Scambetrugsautomat`);
    });
    stream({ seed }, ({ runde }) => {
      const T = [3, 2].flatMap((nr) => {
        const E = runde(nr, { ort: 'Gifhorn', art: 'geuebt', ab: 60 });
        pruefeRunde(E, `Saat ${seed}, Gifhorn, Wette ${nr}`);
        return texte(E);
      });
      ok(T.includes('Ein Automat bei La Famila, wie im Februar 2022.'), `Saat ${seed}, Gifhorn: „La Famila“ fehlt (${T.join(' | ')})`);
    });
  }
}

// --- 6. Ohne hörbare Stimme, mit langsamer Stimme, Ende mitten in der Runde ------------------------------------------------
{
  // stumm (das Gerät hat keine deutsche Stimme, oder Sprache aus, oder Lautstärke null): ihr eigener Takt, die Untertitel
  // stehen trotzdem da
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
        for (const bekannt of [false, true]) {
          const E = runde(w.nr, { bekannt });
          const soll = bekannt ? KG.bekannt : KG.angebot;
          ok(Math.abs(E.phase.ziehen - E.phase.angebot - soll) < 0.1, `${wo}, Wette ${w.nr}: die Erklärung steht ${f1(E.phase.ziehen - E.phase.angebot)} s (${soll})`);
          ok(Math.abs(E.phase.ein - E.phase.fertig - KG.nach) < 0.1, `${wo}, Wette ${w.nr}: der Ausgang steht ${f1(E.phase.ein - E.phase.fertig)} s (${KG.nach})`);
          if (opt.stumm) ok(E.rand.some((r) => r.text === wetteLang(E.R) || r.text === wetteKurz(E.R)), `${wo}, Wette ${w.nr}: kein Untertitel mit der Wette (${E.rand.map((r) => r.text).join(' | ')})`);
        }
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
      ok(wetteIn(E)?.ganz && E.phase.ziehen - E.phase.angebot < KG.angebotMax + 0.1, `${wo}: die Erklärung dauert ${f1(E.phase.ziehen - E.phase.angebot)} s, die Wette ${wetteIn(E)?.ganz ? 'zu Ende' : 'nicht zu Ende'} gelesen`);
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
    ok(w && w.bis < E.phase.ziehen, `hinter einer Durchsage geht es los (${f1(E.phase.ziehen)} s), bevor die Wette vorgelesen ist (${f1(w?.bis)} s)`);
    ok(!E.saetze.some((s) => s.text === KG_REDE.ankunft), `hinter einer Durchsage kommt „${KG_REDE.ankunft}“ noch nach ${f1(vor?.bis)} s`);
  });
}

// --- 7. Die Taste des Geräts --------------------------------------------------------------------------------------------------
{
  // (\b hört vor einem Umlaut auf: Das K in „Kürbis hh wettet 5 €“ ist keine Taste)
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
    return { wo, opt, layout, druck: opt.touch ? 'Tippe' : `Drück ${taste(opt.device)}` };
  });
  ok(new Set(geraete.map((d) => d.druck)).size >= 4, `Tasten: nur ${geraete.map((d) => d.druck).join(', ')}`);
  for (const { wo, opt, layout, druck } of geraete) {
    setKeyLayout(layout);
    jeEins(() => stream({ seed: 3, ...opt }, ({ runde }) => {
      for (const nr of [5, 4]) {
        const E = runde(nr);
        const T = E.saetze.filter((s) => s.szene && /(?:Drück|Tippe)/.test(s.text)).map((s) => s.text);
        ok(T.length === 2 && T.every((t) => t === regelSatz(E.R, druck)), `${wo}, Wette ${nr}: gesprochen „${T.join(' | ')}“, erwartet zweimal „${regelSatz(E.R, druck)}“`);
      }
    }));
  }
  setKeyLayout(null);
}

// --- 8. Der Ausgang in Worten, was gesprochen wird, die Belege ------------------------------------------------------------
{
  const z = (n, scam, farben = {}, t = 0) => ({ n, scam, farben, t });
  for (const [nr, stand, soll, ding, urteil] of [
    [1, z(1, 0, { rot: 1 }), 'Ein roter Kaugummi', 'roter Kaugummi', 'genau'],
    [1, z(1, 0, { blau: 1 }), 'Ein blauer Kaugummi', 'blauer Kaugummi', 'daneben'],
    [1, z(1, 0, { blau: 1 }), 'Zu früh, ein blauer Kaugummi', 'blauer Kaugummi', 'frueh'],
    [1, z(1, 0, { gelb: 1 }), 'Zu spät, ein gelber Kaugummi', 'gelber Kaugummi', 'spaet'],
    [1, z(1, 1), 'Scambetrug', '', 'spaet'],
    [1, z(1, 0, { rot: 2 }), 'Zwei auf einmal, beide rot', 'roter Kaugummi', 'treffer'],
    [1, z(1, 0, { gelb: 2 }), 'Zwei auf einmal, aber kein roter', 'gelber Kaugummi', 'frueh'],
    [2, z(10, 0), 'Zehn Ziehungen, kein Scambetrug'],
    [2, z(3, 1), 'Scambetrug bei Ziehung 3'],
    [3, z(15, 0), 'Fünfzehn Ziehungen, kein Scambetrug'],
    [4, z(16, 0), 'Kein einziger weißer Kaugummi'],
    [4, z(17, 1, { weiss: 1, rot: 15 }), 'Nur ein weißer Kaugummi'],
    [4, z(20, 0, { weiss: 4 }), 'Nur vier weiße Kaugummis'],
    [4, z(9, 0, { weiss: 3 }, 10.02), 'Nur drei weiße Kaugummis'],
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
    ok(bilanz(w, stand, ding, urteil) === soll, `Wette ${nr}, Stand ${JSON.stringify(stand)}: „${bilanz(w, stand, ding, urteil)}“ statt „${soll}“`);
    // … und die Wette ist bei diesem Stand wirklich entschieden: Die Ansage kommt nur dann
    ok(w.ja(stand) || (w.nein && w.nein(stand)) || stand.n >= w.n, `Wette ${nr}: Der Stand ${JSON.stringify(stand)} entscheidet nichts, die Prüfung ist leer`);
  }
  ok(bilanz(KG_KAPUTT, z(1, 1), '', 'leer') === 'Scambetrug', 'Alsfeld: der Ausgang in Worten');
  // Ziel und Kniff nennen dieselben Zahlen, um die gespielt wird
  const ZAHLEN = { 1: ['einen roten'], 2: ['zehnmal'], 3: ['fünfzehnmal'], 4: ['fünf weiße', '10 Sekunden'], 5: ['30 Kaugummis', '20 Sekunden'], 6: ['vier gelbe', '12 Sekunden'] };
  const N = { einen: 1, vier: 4, fünf: 5, zehnmal: 10, fünfzehnmal: 15, 30: 30 };
  for (const w of KG_WETTEN) {
    ok(w.ziel.endsWith('!') && ZAHLEN[w.nr].every((x) => w.ziel.includes(x)) && N[ZAHLEN[w.nr][0].split(' ')[0]] === w.soll && (!w.secs || w.ziel.includes(`${w.secs} Sekunden`)), `Wette ${w.nr}: „${w.ziel}“, gespielt um ${w.soll}${w.secs ? ` in ${w.secs} s` : ''}`);
  }
  for (const w of [...KG_WETTEN, KG_KAPUTT]) {
    const lang = `${w.ziel} ${w.sag}`;
    ok(lang.length <= 100 && w.regel.startsWith('{druck}') && w.regel.length <= 50 && w.kniff.length <= 72, `Wette ${w.nr}: zu lang: „${lang}“ (${lang.length}), „${w.regel}“ (${w.regel.length}), „${w.kniff}“ (${w.kniff.length})`);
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
  const T = KG_REDE;
  const adam = [T.ankunft, ...T.nochmal, ...T.los, T.dreht, T.langsam, T.beides, T.scamErste, ...T.scam, T.scamAus, T.leer, T.geschafft, ...T.verpasst];
  const studio = [T.frueh, T.spaet, T.letzte, T.doppelt, ...ERKLAERT.flatMap((e) => [e.text({ a: { echt: 'gifhorn' }, glaubt: 58 }), e.text({ a: { echt: 'dillich' }, glaubt: 58 })])];
  // (alle Sätze sind dabei: Was hier fehlt, bliebe ungeprüft)
  const rest = Object.values(T).flat().filter((s) => !adam.includes(s) && !studio.includes(s));
  ok(rest.join() === [T.wette, T.gewonnen, T.verloren].join(), `Sätze ohne Prüfung: ${rest.join(' | ')}`);
  for (const s of adam) ok(belegt(s), `ohne Beleg im Kopf von automatenrede.js: „${s}“`);
  ok(!belegt('Ich hole mir jetzt alle Kaugummis.'), 'die Prüfung der Belege findet nichts');
  for (const id of ['SCftwqZKT1U', '55LaX28PTu4', 't0DozIeITSU', '24.03.2022']) ok(kopf.includes(id), `Quelle ${id} fehlt im Kopf von automatenrede.js`);
  // alles bleibt kurz genug, um es nebenbei zu hören, und nennt keine echte Marke
  for (const s of [...adam, ...studio]) ok(s && s.length <= 72 && !/famila/.test(s) && !/\bLeute\b/.test(s), `Satz: „${s}“`);
}

// --- 9. Das Bild dazu ---------------------------------------------------------------------------------------------------------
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
  /** Der Punkt p der Welt im Fenster (Pixel). */
  const bild = (p) => {
    const q = p.clone().project(camera);
    return { x: ((q.x + 1) / 2) * window.innerWidth, y: ((1 - q.y) / 2) * window.innerHeight, da: q.z < 1 };
  };
  /** Oberkante, Mitte und Unterkante seiner Augen im Fenster. */
  const augen = () => {
    const B = new THREE.Box3().setFromObject(kgRun.adam.root.getObjectByName('eyes'));
    const c = B.getCenter(new THREE.Vector3());
    return [B.max.y, c.y, B.min.y].map((y) => bild(c.clone().setY(y)));
  };

  // Jede Kammer jeder Bauart, um die gewettet wird, in Fenstern vom kleinen Handy bis zum großen Bildschirm: Mini Adams Augen
  // liegen ganz frei neben Tafel, Info-Feld, Hinweis und Untertitel (sicht.js tafelFrei), vor dem Ziehen sieht man auch das
  // Fenster der Kammer, um die es geht, und nie steckt die Kamera in seinem Kopf (so war es beim Bau: der Kopf
  // aufgeschnitten, die Kammer dahinter).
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
    /** Die vier Ecken des Fensters der Kammer: { x, y: im Fenster, frei: nichts von Mini Adam davor }. */
    const ecken = () => [-1, 1].flatMap((sx) => [TEIL.win.y0, TEIL.win.y1].map((y) => {
      const p = new THREE.Vector3(k.x + sx * (a.w / 2 - TEIL.win.inset), k.y + y, k.front).applyMatrix4(A.group.matrixWorld);
      const weg = p.clone().sub(camera.position);
      ray.set(camera.position, weg.clone().normalize());
      ray.far = weg.length();
      const teile = [];
      kgRun.adam.root.traverse((o) => o.isMesh && o.visible && KOERPER.has(o.name) && teile.push(o));
      return { ...bild(p), frei: !ray.intersectObjects(teile, false).length };
    }));
    for (const [w, h] of [[1920, 1080], [1600, 900], [1280, 720], [1024, 768], [844, 390], [667, 375], [768, 1024], [390, 844], [390, 664], [375, 553], [360, 560], [667, 325]]) {
      const wo = `${name}, ${w} × ${h}`;
      fenster(w, h);
      const F = tafelFrei(w, h);
      const drin = (p, luft = 0) => p.da && p.x > F.left - luft && p.x < F.right + luft && p.y > F.top - luft && p.y < F.bottom + luft;
      const px = (p) => `${Math.round(p.x)}/${Math.round(p.y)} (frei ${Math.round(F.left)} bis ${Math.round(F.right)}, ${Math.round(F.top)} bis ${Math.round(F.bottom)})`;
      const R = (g.automat = { a, col, w: KG_WETTEN[3], phase: 'aus', phaseT: g.t, z: { scam: 0, farben: {} }, S: new Drehscheibe(KG_WETTEN[3].rad, mulberry32(1), g.t), faellt: [], letzte: null, uhrT: null, geschafft: true });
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
        // (auf den kleinsten Handys ist es höher als der freie Streifen: Dort liegt wenigstens seine Mitte darin)
        const mitte = { da: true, x: E.reduce((x, e) => x + e.x / 4, 0), y: E.reduce((y, e) => y + e.y / 4, 0) };
        ok(F.bottom - F.top < 100 ? drin(mitte) : E.every((e) => drin(e, 0.06 * Math.min(w, h))), `${wo}: ${wann} ist das Fenster der Kammer verdeckt: ${E.map(px).join(' · ')}`);
        ok(E.every((e) => e.frei), `${wo}: ${wann} steht Mini Adam vor dem Fenster der Kammer`);
        ok(augen().every((p) => drin(p, 8)), `${wo}: ${wann} liegt etwas auf Mini Adams Augen: ${augen().map(px).join(' · ')}`);
      }
      for (const phase of ['ziehen', 'fertig']) {
        for (const sek of [0.5, 2.5]) {
          lauf(sek, phase);
          ok(augen().every((p) => drin(p)), `${wo}, ${phase}: Auf Mini Adams Augen liegt etwas: ${augen().map(px).join(' · ')}`);
        }
      }
      ok(nah > 0.6, `${wo}: Die Kamera kommt Mini Adams Kopf bis auf ${nah.toFixed(2)} m nahe`);
      ok(sprung < 0.12, `${wo}: Die Kamera springt mitten in einer Einstellung um ${sprung.toFixed(2)} m`);
      g.automat = null;
      kgStop();
    }
    A.dispose();
  }

  // Echte Runden mit der Szene daneben: Mini Adam bewegt den Mund, wenn man ihn hört (auch in Herrn Schönnbruns Stimme), und nur
  // dann; er zeigt auf die Kammer, solange das Studio die Wette erklärt; er schaut in die Kamera, zum Ziehen zum Automaten, und
  // sein Griff dreht so weit wie die Scheibe auf der Tafel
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
      const falsch = { mund: 0, zeigt: 0, blick: 0, griff: 0 };
      // (so lange, in Sekunden, zeigt, redet oder zieht er schon: Hand und Körper brauchen einen Moment)
      let seit = 0;
      let tat = '';
      const E = runde(nr, {
        art: 'gelegentlich',
        ab: 60,
        bild: (R) => {
          if (!kgRun.on) kgBegin(R);
          arg = null;
          kgPlace(1 / 30);
          if (!arg) return;
          bilder++;
          const S = gesagt.at(-1);
          const dran = S && S.bis === null && S.szene ? S : null;
          if (!!arg.talk !== !!(dran && !dran.voice.startsWith('sprachstudio'))) falsch.mund++;
          const liest = R.phase === 'angebot' && !!dran && [wetteLang(R), wetteKurz(R), regelSatz(R)].includes(dran.text);
          const tut = liest ? 'zeigt' : R.phase === 'ziehen' ? 'zieht' : 'redet';
          seit = tut === tat ? seit + 1 / 30 : 0;
          tat = tut;
          // (beim Ziehen hält er diese Hand unter die Klappe)
          const hand = arg.reach2 ? arg.reach2.k : 0;
          if (seit > 0.5 && (tut === 'redet' ? hand > 0 : hand < 0.99)) falsch.zeigt++;
          // (1: Er schaut genau hin; 0: quer dazu)
          const { rotation, position } = adam.root;
          const zu = (x, z) => (Math.sin(rotation.y) * x + Math.cos(rotation.y) * z) / Math.hypot(x, z);
          if (tut === 'zieht' ? zu(0, -1) < 0.99 : tut === 'redet' && seit > 1 && zu(camera.position.x - position.x, camera.position.z - position.z) < 0.7) falsch.blick++;
          if (tut === 'zieht' && Math.abs(A.kammer(R.col).knob.rotation.z + (R.S.lage(spiel.t) * 2 * Math.PI) / SCHEIBE.n) > 1e-6) falsch.griff++;
        },
      });
      const wo = `Saat ${seed}, Wette ${nr}`;
      // (der Mund geht dem Ton je Satz höchstens ein Bild nach)
      ok(falsch.mund <= 2 * E.saetze.length, `${wo}: In ${falsch.mund} Bildern passt Mini Adams Mund nicht zu dem, was man hört`);
      ok(!falsch.zeigt, `${wo}: In ${falsch.zeigt} Bildern zeigt er nicht auf die Kammer, um die gewettet wird – oder zeigt ohne Grund`);
      ok(!falsch.blick, `${wo}: In ${falsch.blick} Bildern schaut er in die falsche Richtung`);
      ok(!falsch.griff, `${wo}: In ${falsch.griff} Bildern dreht der Griff nicht mit der Scheibe`);
      kgStop();
    });
  }
  adam.animate = animate;
  ok(bilder > 1500, `nur ${bilder} Bilder der Szene geprüft`);
  console.log(`  9. ${bauart.size} Kammern verschiedener Bauart in zwölf Fenstern; ${bilder} Bilder in drei Runden`);
}

console.log(fails ? `automatenrede-test: ${fails} von ${checks} fehlgeschlagen` : `automatenrede-test: alles gut (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
