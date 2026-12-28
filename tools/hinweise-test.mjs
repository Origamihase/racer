// Prüfstand der Hinweise am Rand oben (src/ui/ui.js toast): Wer geht vor, wie lange wartet und steht einer, und haben alle,
// die nur jetzt gelten, eine Frist (src/game/frist.js)?
//
// (Code-Audit 11 R72-A1, 23.12.2026, gefunden vom Grafik-Thread an einer roten Klick-Probe: Am Kaugummiautomaten stand die
// Wette nie am Rand, weil gerade ein Bieter-Chaos begann. Alles stellte sich hinten an, auch was in vier Sekunden vorbei
// ist. Danach über 54 Stunden simuliertes Spiel gemessen: „Kaugummiautomat in 150 m rechts“ stand bis zu 7,6 Sekunden zu
// spät da, „Linke Spur freigeschaltet“ in 11 Fällen gar nicht.)
//   1. Die Schlange selbst, mit dem echten HUD
//   2. Jeder Hinweis im Quelltext, der eine Taste, die Hupe oder eine Entfernung nennt, hat eine Frist
//   3. Ganze Streams: Kein solcher Hinweis fällt aus, die Entfernung stimmt noch, und eine Spontan-Wette ist fast die ganze
//      Zeit ihres Angebots zu sehen
//   4. Gezielte Anfahrten auf einen Automaten während eines Bieter-Chaos oder einer Mysterybox
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as espree from 'espree';
import { SAMMELAKTIONEN } from '../src/data.js';
import { MYSTERY } from '../src/game/gags.js';
import { FRIST } from '../src/game/frist.js';
import { TIPP } from '../src/game/kaugummi.js';
import { WETTE } from '../src/game/wetten.js';
import { seiten, SPIEGEL } from '../src/map/linksverkehr.js';
import { findPlace } from '../src/map/graph.js';
import { autoTarget } from '../src/world/xxl/plan.js';
import { installHud } from './lib/fakedom.mjs';
import { makeStream, DRIVERS } from './stream-sim.mjs';

installHud();
const { UI } = await import('../src/ui/ui.js');

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
};

/** Der Rand oben (ui.js), und was wann dort stand: zeiten – je Hinweis die Sekunden, in denen er zu sehen war. */
function rand() {
  const hud = new UI(document.createElement('div'));
  let t = 0;
  const zeiten = new Map();
  const R = {
    hud,
    zeiten,
    lauf(sek, dt = 1 / 30) {
      for (let i = 0; i < Math.round(sek / dt); i++) {
        hud.tickNotices(dt);
        t += dt;
        const n = hud.notice;
        if (!n) continue;
        if (!zeiten.has(n)) zeiten.set(n, { ab: t, sek: 0 });
        const z = zeiten.get(n);
        z.sek += dt;
        z.bis = t;
      }
      return R;
    },
    da: (n) => hud.notice === n,
    seit: (n) => zeiten.get(n)?.ab ?? Infinity,
    sek: (n) => zeiten.get(n)?.sek ?? 0,
    get t() {
      return t;
    },
  };
  return R;
}
const GEBOT = ['🔨 kröte_mampft bietet 10 € → Fulda', 'info', 'auktion'];
const CHAOS = ['🤑 Bieter-Chaos im Chat: Jeder legt einen Zehner drauf!', 'info'];

// --- 1. Die Schlange --------------------------------------------------------------------------------------------------------
{
  // Rüttel-Probe 1, gemütlich 33 bei 656 s. Beide Grüße gelten nur sechs Sekunden, die Ziele zwanzig.
  const R = rand();
  R.hud.toast('Raid');
  R.lauf(0.8);
  const ziel = R.hud.toast('Neues Ziel', 'info', 'auktion', null, FRIST.neu);
  const stopp = R.hud.toast('Zwischenstopp', 'info', 'zwischen', null, FRIST.neu);
  R.lauf(0.6);
  const wagen = R.hud.toast('Ü-Wagen am Rand', 'info', 'uewagen', null, FRIST.jetzt);
  const brunnen = R.hud.toast('Ein Brunnen! Hupen zum Grüßen', 'info', 'amRand', null, FRIST.jetzt);
  R.lauf(14);
  ok(R.seit(wagen) < R.seit(brunnen) && R.seit(brunnen) < 1.4 + FRIST.jetzt.frist && R.sek(brunnen) > 2.3, 'Die beiden Grüße kamen nicht rechtzeitig und in der richtigen Reihenfolge');
  ok(R.seit(brunnen) < R.seit(ziel) && R.seit(ziel) < R.seit(stopp) && R.sek(stopp) > 2.3, 'Die beiden Ziele kamen nicht der Reihe nach hinter den Grüßen');
}
{
  // Verschiebung 68 in #594. Nach der Laderechnung kommen die Abstimmung und das Hupkonzert
  // fast gleichzeitig. Die Verwarnung wegen des Parkscheins folgt zwei Sekunden nach dem Laden.
  const R = rand();
  const { game: g } = makeStream();
  g.ui.toast = R.hud.toast.bind(R.hud);
  R.hud.toast('Akku voll', 'good');
  const wahl = R.hud.toast('Zwischenstopp?', 'info', 'zwischen', null, FRIST.jetzt);
  R.lauf(0.1);
  g.finishSammel(SAMMELAKTIONEN.find((a) => a.id === 'hupen'), 20);
  R.lauf(1.9);
  const warn = R.hud.toast('Strafzettel', 'warn');
  R.lauf(7);
  const hupe = [...R.zeiten.keys()].find((n) => n.key === 'hupe');
  ok(hupe && R.seit(hupe) <= 1.5 && R.zeiten.get(hupe).bis >= 1.5, 'Beim dritten Hupen fehlt der Hinweis auf den Chat');
  ok(R.seit(warn) < 3.3 && R.sek(warn) >= 2.3 && R.seit(wahl) < FRIST.jetzt.frist && R.sek(wahl) >= 2.3, 'Strafzettel oder Abstimmung hinter dem Hupkonzert verloren');
}
{
  // Nach langem Warten ist vom ersten Hinweis weniger Zeit übrig als von einem neuen mit kürzerer Frist.
  const R = rand();
  for (let i = 0; i < 7; i++) R.hud.toast('Warnung ' + i, 'warn');
  const ziel = R.hud.toast('Neues Ziel', 'info', 'auktion', null, FRIST.neu);
  R.lauf(16);
  const gruss = R.hud.toast('Ein Brunnen!', 'info', 'amRand', null, FRIST.jetzt);
  R.lauf(8);
  ok(R.seit(ziel) < R.seit(gruss) && R.seit(gruss) < 16 + FRIST.jetzt.frist, 'Bereits verstrichene Wartezeit zählt nicht bei der Reihenfolge');
}
{
  // eine Wette, die in vier Sekunden vorbei sein kann, hinter einem Gebot und einem Bieter-Chaos, die eben begonnen haben
  const R = rand();
  R.hud.toast(...GEBOT);
  const chaos = R.hud.toast(...CHAOS);
  const wette = R.hud.toast('🎲 Wette um 10 €', 'info', 'kaugummiWette', null, { ...FRIST.angebot(16), sofort: true });
  R.lauf(1.5);
  ok(R.da(wette), `sofort: nach 1,5 s steht „${R.hud.notice?.text}“ statt der Wette am Rand`);
  R.lauf(14.4);
  ok(R.da(wette), 'Angebot: Es steht nicht bis zum Ende seiner Frist');
  R.lauf(0.3);
  ok(!R.da(wette) && wette.gone, 'Angebot: Es steht nach dem Ende seiner Frist noch da');
  ok(chaos.gone, 'ein Bieter-Chaos, das 14 Sekunden hinter einem Angebot wartete, kommt noch dran');
}
{
  // ein Angebot ohne Eile wartet, bis das Gebot zu lesen war, aber nicht auf das, was hinter dem Gebot anstand
  const R = rand();
  const gebot = R.hud.toast(...GEBOT);
  R.hud.toast(...CHAOS);
  const wette = R.hud.toast('🎲 Rita wettet 5 €', 'info', 'wette', null, FRIST.angebot(WETTE.offer));
  R.lauf(WETTE.offer + 1);
  ok(R.sek(gebot) > 2.3 && R.seit(wette) < 2.6, `Angebot: Das Gebot war ${R.sek(gebot).toFixed(1)} s zu lesen, die Wette kam nach ${R.seit(wette).toFixed(1)} s`);
  ok(R.sek(wette) > WETTE.offer - 2.6 && R.zeiten.get(wette).bis < WETTE.offer + 0.1, `Angebot: ${R.sek(wette).toFixed(1)} s zu sehen, bis ${R.zeiten.get(wette).bis.toFixed(1)} s`);
}
{
  // Dringendes verdrängt das Angebot, danach kommt es wieder; ebenso macht es der freien linken Spur kurz Platz
  for (const [text, kind, gilt, höchstens] of [['🚧 Baustelle in 800 m', 'warn', undefined, 1.3], ['🟢 Linke Spur freigeschaltet', 'good', FRIST.neu, 2.6], ['📻 Radio aus', 'info', FRIST.antwort, 1.3]]) {
    const R = rand();
    const wette = R.hud.toast('🎲 Rita wettet 5 €', 'info', 'wette', null, FRIST.angebot(WETTE.offer));
    R.lauf(0.1);
    const n = R.hud.toast(text, kind, '', null, gilt);
    R.lauf(WETTE.offer + 1);
    ok(R.seit(n) - 0.1 < höchstens && R.sek(n) > 2.3, `„${text}“ kam ${(R.seit(n) - 0.1).toFixed(1)} s nach dem Beginn eines Angebots und stand ${R.sek(n).toFixed(1)} s`);
    ok(R.sek(wette) > WETTE.offer - 3.8 && R.zeiten.get(wette).bis > WETTE.offer - 0.2 && R.zeiten.get(wette).bis < WETTE.offer + 0.1, `„${text}“: Das Angebot war danach nicht bis zum Ende zu sehen (${R.sek(wette).toFixed(1)} s, bis ${R.zeiten.get(wette).bis.toFixed(1)} s)`);
  }
}
{
  // … und wer es annimmt (dropKey), nimmt es auch weg, während es wartet
  const R = rand();
  const wette = R.hud.toast('🎲 Rita wettet 5 €', 'info', 'wette', null, FRIST.angebot(WETTE.offer));
  R.lauf(0.5);
  const warn = R.hud.toast('🚧 Baustelle in 800 m', 'warn');
  R.lauf(1);
  ok(R.da(warn) && !wette.gone, 'ein verdrängtes Angebot gilt als erledigt');
  R.hud.dropKey('wette');
  R.lauf(4);
  ok(wette.gone && !R.hud.noticeBusy(), 'ein angenommenes Angebot kommt noch einmal an den Rand');
}
{
  // eine Entfernung, die drei Sekunden alt ist, kommt nicht mehr; eine von eben schon
  const R = rand();
  R.hud.toast('💥 Noch 2 Karosserie-Punkte', 'bad');
  R.hud.toast('🚓 Verwarngeld', 'bad');
  const weg = R.hud.toast('🍬 Kaugummiautomat in 150 m rechts', 'info', 'kaugummi', null, FRIST.weg);
  R.lauf(10);
  ok(!R.zeiten.has(weg) && weg.gone, `„in 150 m“ stand ${R.seit(weg).toFixed(1)} s später noch am Rand`);
  const Q = rand();
  Q.hud.toast(...GEBOT);
  const neu = Q.hud.toast('🍬 Kaugummiautomat in 150 m rechts', 'info', 'kaugummi', null, FRIST.weg);
  Q.lauf(6);
  ok(Q.seit(neu) < 1.3 && Q.sek(neu) > 3.5, `„in 150 m“ kam nach ${Q.seit(neu).toFixed(1)} s und stand ${Q.sek(neu).toFixed(1)} s`);
}
{
  // Auch der aktualisierte Satz geht durch die Fassade für Linksverkehr.
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const ab = main.indexOf('const uiFacade = {');
  const R = rand();
  const ui = new Function('ui', 'seiten', main.slice(ab, main.indexOf('\n};', ab) + 3) + '\nreturn uiFacade;')(R.hud, seiten);
  const a = ui.toast('Verwarnung', 'bad');
  const b = ui.toast('150 m rechts', 'info', '', null, { ...FRIST.weg, wortlaut: () => '110 m rechts' });
  SPIEGEL.on = true;
  a.drop();
  SPIEGEL.on = false;
  ok(R.da(b) && b.text === '110 m links', `Beim Einblenden im Linksverkehr: „${b.text}“`);
}
{
  // Ein verfallener Tipp darf weder ein Gebot noch eine Verwarnung verkürzen.
  for (const art of ['info', 'bad']) {
    const R = rand();
    const aktuell = R.hud.toast('Aktuell', art);
    const alt = R.hud.toast('Zu spät', 'info', '', null, { ...FRIST.weg, wortlaut: () => null });
    R.lauf(4);
    ok(alt.gone && !R.zeiten.has(alt) && R.sek(aktuell) >= 3.5 && !R.hud.noticeBusy(), `${art} stand wegen eines verfallenen Tipps nur ${R.sek(aktuell).toFixed(1)} s`);
  }
}
{
  // Läuft ein Angebot, darf ein inzwischen verfallener Tipp ihm kein Bild wegnehmen.
  // Auch eine gewöhnliche Nachricht dahinter bleibt bis zum Ende des Angebots in der Schlange.
  for (const danach of [false, true]) {
    const R = rand();
    const wette = R.hud.toast('🎲 Wette', 'info', 'wette', null, FRIST.angebot(6));
    const alt = R.hud.toast('Veraltet', 'info', '', null, { ...FRIST.weg, wortlaut: () => null });
    if (danach) R.hud.toast('Raid');
    R.lauf(6.2);
    ok(alt.gone && !R.zeiten.has(alt) && R.sek(wette) >= 5.9, `Verfallener Tipp unterbricht das Angebot (mit Raid: ${danach})`);
    ok((R.hud.notice?.text || '') === (danach ? 'Raid' : ''), 'Nach dem Angebot stockt der Rand');
  }
}
{
  // warten mehr als vier Neuigkeiten, entfällt die älteste, nicht der Hinweis auf eine Taste davor
  const R = rand();
  R.hud.toast('💥 Noch 2 Karosserie-Punkte', 'bad');
  const taste = R.hud.toast('🔌 Ladestopp einplanen: Taste E', 'info', 'ladestopp', null, FRIST.jetzt);
  const neues = [1, 2, 3, 4, 5].map((k) => R.hud.toast(`🎉 Neuigkeit ${k}`, 'good'));
  ok(!taste.gone && neues[0].gone && !neues.slice(1).some((n) => n.gone), 'zu viele Neuigkeiten: Es entfällt nicht genau die älteste');
  R.lauf(3);
  ok(R.da(taste), 'der Hinweis auf die Taste kommt nicht vor den Neuigkeiten');
  R.lauf(20);
  ok(R.seit(neues[1]) < R.seit(neues[2]), 'Neuigkeiten kommen nicht der Reihe nach');
}

// --- 2. Der Quelltext ---------------------------------------------------------------------------------------------------------
// Ein Hinweis, der eine Taste, die Hupe oder eine Entfernung nennt, gilt nur jetzt: Er ist dringend (warn, bad) oder nennt
// seine Frist. Gelesen werden die Aufrufe von toast mit ihrem Text, samt den Vorlagen, aus denen er kommt.
{
  const SRC = fileURLToPath(new URL('../src/', import.meta.url));
  const dateien = (dir) => readdirSync(dir).flatMap((f) => (statSync(dir + f).isDirectory() ? dateien(`${dir + f}/`) : f.endsWith('.js') ? [dir + f] : []));
  const JETZT = /hinweisTaste|hornKey|\btaste\b|\bkey\b|Knopf|Taste|Hupen \(|\{ m\b|\bm:/;
  /** Aufrufe von toast in einem Quelltext, deren Text nur jetzt gilt, aber weder dringend ist noch eine Frist hat. */
  const ohneFrist = (text) => {
    const out = { alle: 0, jetzt: 0, ohne: [] };
    const gehe = (n) => {
      if (!n || typeof n.type !== 'string') return;
      if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.property.name === 'toast') {
        out.alle++;
        const [was, art] = n.arguments;
        const wort = text.slice(was.start, was.end);
        if (JETZT.test(wort)) {
          out.jetzt++;
          if (!(art && /^'(warn|bad)'$|\? 'bad'/.test(text.slice(art.start, art.end))) && n.arguments.length < 5) out.ohne.push(`${n.loc.start.line}: ${wort.slice(0, 90)}`);
        }
      }
      for (const k in n) for (const c of Array.isArray(n[k]) ? n[k] : [n[k]]) if (c && typeof c.type === 'string') gehe(c);
    };
    gehe(espree.parse(text, { ecmaVersion: 'latest', sourceType: 'module', loc: true, range: false }));
    return out;
  };
  let alle = 0;
  let jetzt = 0;
  for (const f of dateien(`${SRC}game/`)) {
    const r = ohneFrist(readFileSync(f, 'utf8'));
    alle += r.alle;
    jetzt += r.jetzt;
    for (const o of r.ohne) ok(false, `${f.slice(SRC.length)}:${o} nennt eine Taste oder eine Entfernung, aber keine Frist (frist.js FRIST)`);
  }
  // (Untergrenzen mit Luft: Zwei Zweige nahmen je einen Hinweis heraus, jeder war für sich grün, zusammen fehlte einer)
  ok(alle > 60 && jetzt > 10, `nur ${alle} Hinweise gefunden, ${jetzt} mit Taste oder Entfernung. Sucht das Muster noch richtig?`);
  // (Gegenprobe: der alte Aufruf am Automaten fällt auf, einer mit Frist, ein dringender und ein Gebot nicht)
  const probe = ohneFrist("g.ui.toast(`Annehmen: Hupen (${key})`, 'info', 'wette');\ng.ui.toast(`Annehmen: Hupen (${key})`, 'info', 'wette', null, FRIST.jetzt);\ng.ui.toast(`in ${m} m: Taste`, 'warn');\ng.ui.toast(`${x} bietet`, 'info');");
  ok(probe.alle === 4 && probe.jetzt === 3 && probe.ohne.length === 1, `Gegenprobe: ${JSON.stringify(probe)}`);
}

// --- 3. Ganze Streams ------------------------------------------------------------------------------------------------------------
// Drei Streams zu 60 Minuten mit dem echten Rand: Ein Hinweis mit Frist fällt nur aus, wenn ein neuerer ihn ersetzt hat oder
// er sich erledigt hat (dropKey), nie, weil er zu lange warten musste.
{
  const summe = { mit: 0, wetten: 0, wetteSek: 0, automaten: 0, verfallen: [] };
  for (const [fahrer, seed] of [['zuegig', 11], ['mittel', 26], ['gemuetlich', 33]]) {
    const sim = makeStream({ driver: DRIVERS[fahrer], seed, charge: true, live: true });
    const g = sim.game;
    const hud = new UI(document.createElement('div'));
    const mit = [];
    g.ui.toast = (text, kind, key, parts, gilt) => {
      const n = hud.toast(text, kind, key, parts, gilt);
      if (n.frist) mit.push({ n, at: g.t, ab: hud.notice === n ? g.t : null, sek: 0, weg: null });
      return n;
    };
    g.ui.dropKey = (key) => hud.dropKey(key);
    g.ui.noticeBusy = () => hud.noticeBusy();
    const dt = 0.1;
    for (let i = 0; i < 3600 / dt; i++) {
      sim.step(dt);
      hud.tickNotices(dt);
      const p = hud.notice && hud.notice.frist ? mit.findLast((q) => q.n === hud.notice) : null;
      if (!p) continue;
      p.ab ??= g.t;
      if (p.weg === null && /Kaugummiautomat in/.test(p.n.text)) p.weg = +/in (\d+) m/.exec(p.n.text)[1] - (g.kaugummi.ahead(400)?.d ?? 0);
      p.sek += dt;
    }
    for (const p of mit) {
      summe.mit++;
      if (p.ab === null && p.n.gone && p.n.wait >= p.n.frist) summe.verfallen.push(`${fahrer} ${seed}, ${p.at.toFixed(0)} s: „${p.n.text}“`);
      if (p.weg !== null) {
        summe.automaten++;
        ok(Math.abs(p.weg) <= 5, `${fahrer} ${seed}, ${p.at.toFixed(0)} s: „${p.n.text}“ stand am Rand, mit ${p.weg.toFixed(1)} m Abweichung`);
      }
      if (/Annehmen: Hupen/.test(p.n.text) && p.at < 3600 - WETTE.offer) {
        summe.wetten++;
        summe.wetteSek += p.sek;
        ok(p.sek >= 3, `${fahrer} ${seed}, ${p.at.toFixed(0)} s: „${p.n.text}“ war nur ${p.sek.toFixed(1)} von ${WETTE.offer} s zu sehen`);
      }
    }
  }
  ok(summe.verfallen.length === 0, `wartete, bis die Frist vorbei war: ${summe.verfallen.join(' · ')}`);
  ok(summe.wetten > 20 && summe.wetteSek / summe.wetten > WETTE.offer * 0.8, `${summe.wetten} Wetten, im Mittel ${(summe.wetteSek / summe.wetten).toFixed(1)} von ${WETTE.offer} s zu sehen`);
  console.log(`  drei Streams: ${summe.mit} Hinweise mit Frist, ${summe.wetten} Wetten im Mittel ${(summe.wetteSek / summe.wetten).toFixed(1)} von ${WETTE.offer} s zu sehen, ${summe.automaten} × Entfernung zum Kaugummiautomaten`);
}

// --- 4. Entfernung bei der ersten Anzeige ----------------------------------------------------------------------------------------
// Die Gebote bestimmen die Route. Mit Verschiebung 2 in #463 kamen die drei Streams nur an einem Automaten vorbei (Gera).
// Deshalb zusätzlich fünf Anfahrten mit Geld für eine Wette, auch wenn der Chat die ganze Zeit ins Ausland geboten hat.
// Verschiebung 69 in #594: Die Mysterybox belegt den Platz länger als die drei Sekunden einer festen Entfernungsangabe.
for (const [ort, kmh, touch, box] of [['Alsfeld', 30, false], ['Gifhorn', 50, true], ['Borken (Hessen)', 50, false], ['Gera', 30, true], ['Gifhorn', 50, true, true]]) {
  const sim = makeStream({ wallet: 100, driver: { ...DRIVERS.mittel, cruise: kmh } });
  const { game: g, trip, DT } = sim;
  const ziel = findPlace(ort);
  trip.setTarget(ziel);
  const nah = () => g.kaugummi.ahead(TIPP.at + 15);
  for (let i = 0; i < 30000 && nah()?.a.place !== ziel; i++) trip.update(trip.s + 10, autoTarget(trip));
  if (nah()?.a.place !== ziel || nah().d <= TIPP.at) {
    ok(false, `${ort}: Anfahrt zum Automaten fehlt`);
    continue;
  }
  const R = rand();
  g.ui.toast = R.hud.toast.bind(R.hud);
  g.ui.dropKey = R.hud.dropKey.bind(R.hud);
  g.ui.noticeBusy = R.hud.noticeBusy.bind(R.hud);
  g.touchUI = touch;
  g.player.s = trip.s;
  g.player.speed = kmh / 3.6;
  const kiste = box && R.hud.toast('Mysterybox', 'good', 'mystery');
  if (kiste) Object.assign(kiste, { t: MYSTERY.show, hold: MYSTERY.shake + MYSTERY.read });
  else {
    R.hud.toast(...GEBOT);
    R.hud.toast(...CHAOS);
  }
  let rest = null, meter = null;
  for (let i = 0; i < 6 / DT; i++) {
    sim.step(DT);
    R.lauf(DT);
    const treffer = /Kaugummiautomat in (\d+) m/.exec(R.hud.notice?.text);
    if (treffer) {
      meter = Number(treffer[1]);
      rest = nah()?.d;
      break;
    }
  }
  if (kiste) ok(R.sek(kiste) >= kiste.hold - DT, 'Die Mysterybox verschwindet, bevor ihr Inhalt lesbar ist');
  ok(rest > 90 && rest <= TIPP.at && Math.abs(rest - meter) <= 5, `${ort} nach ${box ? 'Mysterybox' : 'Bieter-Chaos'}: Tipp bei Tempo ${kmh} ${rest == null ? 'nicht angezeigt' : `„in ${meter} m“ bei ${rest.toFixed(1)} m`}`);
}

console.log(`hinweise-test: ${checks - fails}/${checks} Prüfungen bestanden`);
if (fails) process.exit(1);
