// Ansagen und Kamera am Kaugummiautomaten. Zum Anhören aller Zeilen mit Zeiten:
// node tools/automatenrede-test.mjs --zeig [Ort] [ja|nein|ohne] [bekannt] [Saat] [Tempo] [tv]
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { mitStimme } from './lib/stimme.mjs';
import { automatIn } from './lib/kaugummirunde.mjs';
import { installDom } from './lib/fakedom.mjs';
import { townLen, spotIn } from '../src/map/graph.js';
import { postAt, PARK_STOP_AFTER } from '../src/map/parks.js';
import { automatOf, automatenOrte, BALL, FARBE } from '../src/world/xxl/kaugummi.js';
import { KG, KG_WETTEN, AUTOMATEN_TV, heftOf } from '../src/game/kaugummi.js';
import { KG_KAPUTT } from '../src/game/kaugummiwetten.js';
import { REDE, KG_REDE, bilanz } from '../src/game/automatenrede.js';
import { tafelFrei } from '../src/ui/sicht.js';
import { readFileSync } from 'node:fs';
import { fmtEuro, smoothstep } from '../src/util.js';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  console.log('  FEHLER: ' + msg);
};
const f1 = (x) => (x === null || x === undefined ? '–' : x.toFixed(1));
const ORTE = Object.fromEntries(['Borken (Hessen)', 'Alsfeld', 'Gifhorn'].map((n) => [n, automatIn(n)]));

/**
 * f({ g, runde, lauf }) in einem Stream mit hörbaren Stimmen (tempo, stumm: lib/stimme.mjs). tv: Die erste Runde beginnt mit
 * „Automaten-TV?“ · device, touch: das Gerät des Spielers.
 * runde(nr, opts) spielt die Wette am Automaten in ort. art = ja/nein oder null für Zuschauen.
 * ab: Bedenkzeit seit dem Aussteigen. bild: nach jedem Spielschritt. abbruch beendet den Stream. davor: Diese Durchsage
 * spricht das Studio noch, wenn die Runde beginnt.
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
      const runde = (nr, { ort = 'Borken (Hessen)', bekannt = false, art = null, ab = null, taste: druck = null, bild = () => {}, abbruch = null, davor = '' } = {}) => {
        const { sec, a } = ORTE[ort];
        const kg = g.kaugummi;
        for (let i = 0; i < 400 && (g.speech.busy || g.speech.queue.length || g.tv || g.charging || g.halt); i++) lauf(0.25);
        // (der Wagen steht, wie im Spiel: Sonst kam er mitten in der Runde am nächsten Brunnen an, und „Willkommen bei
        // BrunnenTV!“ brach sie ab. Rüttel-Probe mit der Verschiebung 17, 23.12.2026)
        const { cruise } = S.driver;
        S.driver.cruise = S.p.speed = 0;
        g.money = 100;
        const w = ort === 'Alsfeld' ? KG_KAPUTT : KG_WETTEN.find((x) => x.nr === nr);
        kg.wettenFor = () => [w];
        g.save ||= {};
        heftOf(g.save).r = Number(bekannt);
        if (davor) {
          g.speech.say(davor, 'sprachstudio', {});
          lauf(1);
        }
        const von = { gesagt: gesagt.length, rand: rand.length };
        const t0 = g.t;
        const R = kg.start({ a, sec });
        const phase = {};
        const muenzen = [];
        while (kg.run && g.t - t0 < 90) {
          const t = g.t - t0;
          if (abbruch !== null && t >= abbruch) g.end('quit');
          if (R.phase === 'angebot' && art && t >= (ab ?? 0)) kg.tippe(art);
          else if (R.phase === 'ziehen' && druck?.(g.t, R)) kg.press();
          lauf(S.DT);
          if (kg.run) bild(R, g.t - t0);
          if (R.phase !== 'aus') phase[R.phase] ??= g.t - t0;
          if (R.letzte?.i > muenzen.length) muenzen.push(g.t - t0);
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
if (process.argv[2] === '--zeig') {
  const [ort = 'Borken (Hessen)', art = 'ohne', bekannt = '', seed = '3', tempo = '1', tv = ''] = process.argv.slice(3);
  stream({ seed: +seed, tempo: +tempo, tv: !!tv }, ({ runde }) => {
    for (const nr of KG_WETTEN.map((w) => w.nr)) {
      if (!ORTE[ort].a.kammern.includes(KG_WETTEN.find((w) => w.nr === nr).kammer)) continue;
      const E = runde(nr, { ort, art: art === 'ohne' ? null : art, bekannt: !!bekannt && bekannt !== '0' });
      console.log(`\nWette ${nr}, ${ort}: ${E.R.geschafft ? 'geschafft' : 'nicht geschafft'}, ${E.R.z.n} Ziehungen, ${E.R.z.scam} Scambetrug · Angebot ${f1(E.phase.angebot)}, Ziehen ${f1(E.phase.ziehen)}, erste Münze ${f1(E.muenzen[0])}, fertig ${f1(E.phase.fertig)}, ein ${f1(E.phase.ein)}, Ende ${f1(E.ende)}`);
      for (const s of E.saetze) console.log(`  ${f1(s.von).padStart(5)} bis ${f1(s.bis).padStart(5)}  ${s.voice.padEnd(14)} ${s.text}${s.ganz ? '' : '  (abgebrochen)'}`);
    }
  });
  process.exit(0);
}

const STIMMEN = new Set(['adam', 'schoennbrun', 'sprachstudio', 'sprachstudioM']);

const frage = (R) => R.w.frage + ' Tippst du auf Ja oder Nein?';
const regelSatz = (R) => 'Der Chat wettet mit Kanalpunkten. Du zahlst nur ' + (R.w.kaputt ? 20 : 10) + ' Cent pro Zug.';
const wetteIn = (E) => E.saetze.find((s) => s.text === frage(E.R));
const ausgangIn = (E) => E.saetze.find((s) => s.szene && s.text.startsWith(E.R.bilanz));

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
  const wette = drin.filter((s) => s.text === frage(R));
  const regel = drin.filter((s) => s.text === regelSatz(R));
  ok(wette.length <= 1 && wette.every((s) => s.voice.startsWith('sprachstudio') && s.von < phase.ziehen), wo + ' Frage nach Start');
  ok(regel.length <= Number(!E.bekannt) && regel.every((s) => s.von < phase.ziehen), wo + ' Erklärung nach Start');
  for (let i = 1; i < drin.length; i++) ok(drin[i].von >= drin[i - 1].bis - 0.05, wo + ' Sätze überlappen');
  const aus = ausgangIn(E);
  ok(aus && aus === drin.at(-1), wo + ' falscher letzter Satz ' + drin.at(-1)?.text + ' statt ' + R.bilanz);
  if (aus) {
    ok(aus.text.startsWith(R.ergebnis === 'ja' ? 'Ja!' : 'Nein!'), wo + ' falsche Auflösung');
    ok(R.geschafft ? aus.text.includes(R.name) && aus.text.includes(fmtEuro(R.stake))
      : R.tipp ? aus.text.includes('falsch') : aus.text.includes('Kanalpunkte'), wo + ' falsche Auszahlung');
    ok(aus.voice.startsWith('sprachstudio') && aus.von >= phase.fertig - 0.05, `${wo}: der Ausgang schon bei ${f1(aus.von)} s, entschieden bei ${f1(phase.fertig)} s`);
    ok(phase.ein - aus.von > REDE.ausgang - 0.1, `${wo}: Mini Adam steigt ${f1(phase.ein - aus.von)} s nach Beginn der Ansage ein`);
  }
  ok(phase.ein - phase.fertig < KG.nachMax + 0.1, `${wo}: der Ausgang dauert ${f1(phase.ein - phase.fertig)} s`);
}

for (const bekannt of [false, true]) {
  for (const art of [null, 'ja', 'nein']) {
    stream({ seed: bekannt ? 11 : 13, tv: art === 'nein' }, ({ runde }) => {
      for (const w of [...KG_WETTEN, KG_KAPUTT]) {
        const E = runde(w.nr, { bekannt, art, ort: w.kaputt ? 'Alsfeld' : 'Borken (Hessen)' });
        const wo = w.nr + ', ' + art + (bekannt ? ' bekannt' : ' erste Runde');
        pruefeRunde(E, wo);
        if (!art) {
          const satz = wetteIn(E);
          ok(satz?.ganz && E.phase.ziehen - satz.bis >= KG.angebot - 0.1, wo + ' zu wenig Zeit nach der Frage');
          ok(E.saetze.some((s) => s.text === regelSatz(E.R)) === !bekannt, wo + ' Erklärung');
          ok(E.saetze.some((s) => s.text === 'Nummer eins.' && s.voice === 'adam'), wo + ' Zählen fehlt');
        } else {
          ok(E.phase.ziehen < 1.5 && E.R.tipp === art, wo + ' der Tipp startet nicht sofort');
          ok(!wetteIn(E), wo + ' alte Frage nach dem Tipp');
        }
      }
    });
  }
}
ok(bilanz(KG_WETTEN[0], { n: 3, farben: { rot: 1 } }) === 'Ja! Rot in Zug 3!', 'Treffer im dritten Zug');
ok(bilanz(KG_KAPUTT, { n: 1, scam: 1 }) === 'Nein! Die rechte Säule ist kaputt.', 'Alsfeld');
// Der Nachklang von „Nummer eins“ stand noch neben dem dritten Zug. Für jede Nummer
// den ersten Schritt prüfen, in dem sie weg sein muss. Hörbare Sätze enden in Ruhe.
for (const stumm of [true, false]) {
  stream({ seed: 7, stumm }, ({ g, runde }) => {
    let nummer = null, zuletzt = null, geprueft = 0, weiter = 0, alt = 0;
    const E = runde(4, { art: 'ja', ab: 2.6, bekannt: true, taste: () => true, bild(R) {
      // Keine Scams oder Doppelzüge, damit auch verschobene Würfe die Nummern sicher erreichen.
      if (R.phase === 'aus') R.folge.fill(['gelb']);
      const s = g.kaugummi.rede.satz;
      if (s?.line && s !== zuletzt) {
        if (zuletzt) ok(zuletzt.line.t <= 0, 'Nach dem neuen Satz erscheint der alte wieder: ' + zuletzt.text);
        zuletzt = s;
      }
      if (s?.id === 'nummer' && s.line && nummer?.satz !== s) nummer = { satz: s, zug: R.letzte };
      if (!nummer || nummer.geprueft || (nummer.zug === R.letzte && R.phase === 'ziehen')) return;
      const { satz } = nummer;
      if (!stumm && !satz.ende && !satz.weg) {
        ok(satz.line.t > 0, 'Untertitel während der Ansage gelöscht');
        weiter++;
        return;
      }
      nummer.geprueft = true;
      geprueft++;
      if (satz.line.t > 0) alt++;
    } });
    ok(geprueft > 0 && !alt, alt + ' von ' + geprueft + ' Nummern zu lange sichtbar, stumm ' + stumm);
    if (!stumm) ok(weiter > 0 && E.saetze.filter((s) => s.text.startsWith('Nummer ')).every((s) => s.ganz), 'Laufende Nummer abgebrochen');
  });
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
          const soll = KG.angebot;
          ok(Math.abs(E.phase.ziehen - E.phase.angebot - soll) < 0.1, `${wo}, Wette ${w.nr}: die Erklärung steht ${f1(E.phase.ziehen - E.phase.angebot)} s (${soll})`);
          ok(Math.abs(E.phase.ein - E.phase.fertig - KG.nach) < 0.1, `${wo}, Wette ${w.nr}: der Ausgang steht ${f1(E.phase.ein - E.phase.fertig)} s (${KG.nach})`);
          if (opt.stumm) ok(E.rand.some((r) => r.text === frage(E.R)), `${wo}, Wette ${w.nr}: kein Untertitel mit der Wette (${E.rand.map((r) => r.text).join(' | ')})`);
        }
      }
    });
  }
  // eine Stimme, die ein gutes Drittel länger braucht als geschätzt: Alles bleibt in der Reihe, und die Runde wartet auf den
  // Ausgang – aber nie länger als …Max
  stream({ seed: 4, tempo: 1.35 }, ({ runde }) => {
    for (const nr of [3, 4, 'gruen-5-1', 'rosa-14-2', 1]) {
      const E = runde(nr);
      const wo = `langsame Stimme, Wette ${nr}`;
      ok(ausgangIn(E) && ausgangIn(E).von < E.phase.ein, `${wo}: der Ausgang ist nicht zu hören, bevor Mini Adam einsteigt`);
      ok(wetteIn(E)?.ganz && E.phase.ziehen - E.phase.angebot < KG.angebotMax + 0.1, `${wo}: die Erklärung dauert ${f1(E.phase.ziehen - E.phase.angebot)} s, die Wette ${wetteIn(E)?.ganz ? 'zu Ende' : 'nicht zu Ende'} gelesen`);
      const drin = E.saetze.filter((s) => s.von < E.ende);
      for (let j = 1; j < drin.length; j++) ok(drin[j].von >= drin[j - 1].bis - 0.05, `${wo}: „${drin[j].text}“ beginnt, bevor „${drin[j - 1].text}“ zu Ende ist`);
    }
  });
  // „Noch 5 s zum Tippen“: Wer nur zuschaut, sieht die Sekunden von acht bis null laufen, erst dann fällt die erste Münze.
  // Auch wenn das Studio vor der Runde noch etwas ansagt oder langsam spricht (Code-Audit 11 R81-A18)
  const durchsage = 'Achtung, eine Durchsage aus dem Sprachstudio: Der alte Mini Adam wird gebeten, sich am Brunnen zu melden, seine Mama wartet dort schon.';
  for (const [tempo, davor, tv] of [[1, '', true], [1, durchsage, false], [1.2, '', false], [1.2, durchsage, true]]) {
    stream({ seed: 3, tempo, tv }, ({ g, runde }) => {
      for (const nr of ['rot-5-1', 'rosa-14-2', 3]) {
        for (const bekannt of [false, true]) {
          const sekunden = [];
          const E = runde(nr, { bekannt, davor, bild: (R) => R.phase === 'angebot' && sekunden.push(g.kaugummi.tafel().rest) });
          const da = sekunden.filter((x) => x !== null);
          const wo = `Wette ${nr}, Tempo ${tempo}${davor ? ', eine Durchsage davor' : ''}${tv ? ', Automaten-TV' : ''}`;
          ok(da[0] > KG.angebot - 0.2 && da.at(-1) < 0.2, `${wo}: gezogen wird, während ${da.length ? 'noch ' + f1(da.at(-1)) + ' s dastehen' : 'noch keine Frist läuft'}`);
          ok(E.phase.ziehen - E.phase.angebot < KG.angebotMax + 0.2, `${wo}: gezogen wird erst nach ${f1(E.phase.ziehen - E.phase.angebot)} s`);
        }
      }
    });
  }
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
// --- 9. Das Bild dazu ---------------------------------------------------------------------------------------------------------
installDom();
const THREE = await import('three');
const { setSceneContext } = await import('../src/scenes/context.js');
const { kgRun, kgBegin, kgPlace, kgStop, kgLicht } = await import('../src/scenes/kaugummi.js');
const { setFov } = await import('../src/main/kameras.js');
const { buildAutomat, TEIL } = await import('../src/models/kaugummiautomat.js');
{
  // Was aus der Klappe fällt, hat die Farbe, um die gewettet wird: dieselbe wie im Sichtfenster, auf der Tafel und im Heft (Code-Audit 11
  // R84-A225, 2.1.2027: Gelb sah aus wie Orange, Orange wie Rot und Lila fast wie Blau)
  const A = buildAutomat(ORTE.Gifhorn.a);
  for (const [f, soll] of Object.entries(BALL)) {
    const ist = '#' + A.ball(f).material.color.getHexString();
    ok(ist === soll, `Die Kugel „${FARBE[f]}“ kommt mit der Farbe ${ist} aus der Klappe statt ${soll}`);
  }
  A.dispose();
}
{
  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.25, 3000);
  const imAuto = new THREE.Group();
  // (die Innenraumleuchte, models/tesla.js: userData.woanders holt sie aus dem Wagen)
  const cabinLight = new THREE.SpotLight(0xfff1dd, 0, 2.2, 0.62, 0.6, 1.5);
  const nix = () => {};
  /** Die Szene am Automaten A im Spiel g (sonst setzt main.js den Kontext). */
  const buehne = (g, A) => setSceneContext({ game: g, camera, setFov, view: 'drone', drone: {}, fxState: {}, audio: null, UP_AXIS: new THREE.Vector3(0, 1, 0), get worldT() { return g.t; }, xxl: { signs: { automat: () => A } }, tesla: { adam: { root: imAuto }, cabinLight }, updateCarMatrix: nix, placeDrone: nix, placeInterior: nix, cockpit: {} });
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

  /**
   * Wie viel von der Lampe auf sein Gesicht fällt: 0 nichts … 1 mitten im Lichtkegel, von vorn. (2.1.2027: Nachts stand er als
   * Umriss vor dem Automaten, die Lampe blieb im Wagen)
   */
  const hellt = () => {
    const [von, zu] = [cabinLight.userData.woanders, cabinLight.target.userData.woanders];
    if (!von || !zu) return 0;
    const gesicht = kgRun.adam.root.getObjectByName('eyes').getWorldPosition(new THREE.Vector3());
    const weg = gesicht.clone().sub(von);
    const kegel = 1 - smoothstep(cabinLight.angle * (1 - cabinLight.penumbra), cabinLight.angle, weg.angleTo(zu.clone().sub(von)));
    const vorn = new THREE.Vector3(0, 0, 1).applyQuaternion(kgRun.adam.root.getWorldQuaternion(new THREE.Quaternion()));
    return weg.length() < 0.95 * cabinLight.distance ? kegel * Math.max(0, -weg.normalize().dot(vorn)) : 0;
  };
  ok(kgLicht(0) === 0 && kgLicht(1) > 3, `Die Lampe am Automaten: am Tag ${kgLicht(0)}, nachts ${kgLicht(1)}`);
  ok(/kgRun\.on \? kgLicht\(phase\.nacht\)/.test(readFileSync(new URL('../src/main.js', import.meta.url), 'utf8')), 'main.js stellt die Lampe am Automaten nicht ein');

  // Jede Kammer jeder Bauart, um die gewettet wird, in Fenstern vom kleinen Handy bis zum großen Bildschirm: Mini Adams Augen
  // liegen ganz frei neben Tafel, Info-Feld, Hinweis und Untertitel (sicht.js tafelFrei), vor dem Ziehen sieht man auch das
  // Fenster der Kammer, um die es geht, und nie steckt die Kamera in seinem Kopf (so war es beim Bau: der Kopf
  // aufgeschnitten, die Kammer dahinter).
  const bauart = new Map();
  for (const p of automatenOrte()) {
    const tl = townLen(p.pop);
    const at = postAt(p.i, tl, spotIn(tl));
    const a = automatOf({ kind: 'stadt', place: p.i, node: p.node, s0: 1000, s1: 1000 + tl, id: 'kg' + p.i, spotS: 1000 + spotIn(tl), postAt: at, postS: 1000 + at.halt - PARK_STOP_AFTER });
    for (const kind of a ? [...new Set([...KG_WETTEN, KG_KAPUTT].map((w) => w.kammer))] : []) {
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
      const R = (g.automat = { a, col, w: KG_WETTEN[3], phase: 'aus', phaseT: g.t, z: { scam: 0, farben: {} }, schale: [], faellt: null, letzte: null, geschafft: true });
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
        ok(hellt() > 0.5, `${wo}: ${wann} fällt das Licht nicht auf Mini Adams Gesicht (${hellt().toFixed(2)})`);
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
      ok(!cabinLight.userData.woanders && !cabinLight.target.userData.woanders, `${wo}: Nach der Runde leuchtet die Lampe weiter am Automaten statt im Wagen`);
    }
    A.dispose();
  }

  // Echte Runden mit der Szene daneben: Mini Adam bewegt den Mund, wenn man ihn hört (auch in Herrn Schönnbruns Stimme), und nur
  // dann; er zeigt auf die Kammer, solange das Studio die Wette erklärt; er schaut in die Kamera, zum Ziehen zum Automaten, und
  // sein Griff dreht einmal pro Münze
  const { adam } = kgRun;
  const { animate } = adam;
  let arg = null;
  adam.animate = (t, s) => ((arg = s), animate.call(adam, t, s));
  let bilder = 0;
  for (const [seed, tv, nr] of [[3, true, 3], [4, false, 4], [5, true, 'rosa-14-2']]) {
    stream({ seed, tv }, ({ g: spiel, runde, gesagt }) => {
      const A = buildAutomat(ORTE['Borken (Hessen)'].a);
      buehne(spiel, A);
      fenster(1600, 900);
      const falsch = { mund: 0, zeigt: 0, blick: 0, griff: 0 };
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
          const liest = R.phase === 'angebot' && !!dran && [frage(R), regelSatz(R)].includes(dran.text);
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
          if (tut === 'zieht' && Math.abs(A.kammer(R.col).knob.rotation.z + (R.faellt ? smoothstep(0, R.faellt.dur, spiel.t - R.faellt.t0) * 2 * Math.PI : 0)) > 1e-6) falsch.griff++;
        },
      });
      const wo = `Saat ${seed}, Wette ${nr}`;
      // (der Mund geht dem Ton je Satz höchstens ein Bild nach)
      ok(falsch.mund <= 2 * E.saetze.length, `${wo}: In ${falsch.mund} Bildern passt Mini Adams Mund nicht zu dem, was man hört`);
      ok(!falsch.zeigt, `${wo}: In ${falsch.zeigt} Bildern zeigt er nicht auf die Kammer, um die gewettet wird – oder zeigt ohne Grund`);
      ok(!falsch.blick, `${wo}: In ${falsch.blick} Bildern schaut er in die falsche Richtung`);
      ok(!falsch.griff, `${wo}: In ${falsch.griff} Bildern passt die Griffstellung nicht zur Ziehung`);
      kgStop();
    });
  }
  adam.animate = animate;
  ok(bilder > 1500, `nur ${bilder} Bilder der Szene geprüft`);
  console.log(`  9. ${bauart.size} Kammern verschiedener Bauart in zwölf Fenstern; ${bilder} Bilder in drei Runden`);
}

console.log(fails ? `automatenrede-test: ${fails} von ${checks} fehlgeschlagen` : `automatenrede-test: alles gut (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
