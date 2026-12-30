// Prüfstand des Zwischenstopps (Spielspaß-Audit G5, game/zwischenstopp.js): Auf dem Weg zu einem weiten Ziel ruft Mini
// Adam „Zwischenstopp! Eins in den Chat für …, zwei für …“, der Chat stimmt mit Zahlen ab, der Brunnen mit den meisten
// Stimmen wird angefahren (eine Folge BrunnenTV unterwegs, ein paar Ortsspenden), danach geht es weiter zum Ziel der
// Runde. Belege im Kopf von game/zwischenstopp.js.
//   node tools/zwischenstopp-test.mjs [Streams (8)] [Minuten je Stream (60)]
// Geprüft wird (simulierte Streams, tools/stream-sim.mjs, vier Fahrertypen):
// 1. Wie oft: im Schnitt einer bis drei Zwischenstopps je Stunde, kein Stream mit mehr als vier, jede Abstimmung endet
//    mit einem Ergebnis (oder fällt ganz aus, bevor Mini Adam sie ausruft, oder ein Ladestopp geht vor, siehe 9.).
// 2. Die Wahl: zwei oder drei Brunnen auf dem Weg (nicht besucht, nicht das Ziel, kein Rasthof), verschieden weit, mit
//    höchstens ZWISCHEN.umweg Sekunden Umweg. Mini Adam ruft sie mit seiner Stimme aus und schreibt nie in den Chat.
// 3. Die Stimmen: frühestens mit dem Delay des Streams (SYNC_CODE.delay) nach dem Ruf, jeder Zuschauer einmal, nur die
//    Zahlen der Brunnen; es gewinnt der Brunnen mit den meisten Stimmen (bei Gleichstand die letzte Nachricht).
// 4. Die Runde: Nach der Wahl nennt das Navi den Brunnen des Zwischenstopps (in der Navi-Zeile mit „Zwischenstopp“
//    statt des Gebots) und plant dorthin, danach wieder das Ziel
//    der Runde. Während der Abstimmung und bis zur Ankunft am Ziel bietet niemand; nach der Folge am Zwischenstopp (im
//    Album als Folge unterwegs) sagt OMI „Weiter zum Ziel“, und das Ziel der Runde wird erreicht. Die Runde samt
//    Zwischenstopp dauert beim zügigen und mittleren Fahrer höchstens 20 Minuten (der Eigentümer am 19.12.2026: „Über
//    20min sollte eine Fahrt zum nächsten Ziel nicht dauern - außer man verfahrt sich :)“). Runden, in denen ein
//    Ladestopp lief, zählen dabei nicht: Er darf die Runde länger machen (Entscheidung des Eigentümers 20.12.2026 zu
//    Code-Audit 11 R33, Frage 1: „Runde darf länger werden“). In den Streams geprüft wird, dass jeder Umweg, der zur Wahl
//    steht, in die Zeit der Runde passt (ZWISCHEN.takt), in gebauten Lagen, wie lange sie wirklich dauert (4b).
// 5. Verpasst: Rollt der Wagen am Brunnen des Zwischenstopps vorbei, sagt OMI es, und es geht weiter zum Ziel.
// 6. bis 17.: was sonst noch in eine Abstimmung fallen kann, je Fall in mehreren Lagen.
// Ab 4b wird die Lage gebaut (tools/lib/zwischenlage.mjs), nicht gesucht: Im echten Stream passt alles nur etwa zweimal je
// Stunde.
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { Speech } from '../src/speech.js';
import { ZWISCHEN, ZWISCHEN_TEXT, zwischenUmweg } from '../src/game/zwischenstopp.js';
import { SYNC_CODE } from '../src/game/synccode.js';
import { fillTemplate } from '../src/data.js';
import { places } from '../src/map/graph.js';
import { WETTEN, WETTE } from '../src/game/wetten.js';
import { WETTEN_LINES } from '../src/data.js';
import { CENT_RULE } from '../src/game/memes.js';
import { installHud } from './lib/fakedom.mjs';
import { vielfahrer, radFaellig, omiFertig } from './lib/gluecksrad.mjs';
import { zwischenlage, bereit } from './lib/zwischenlage.mjs';
import { hupeFrei } from './lib/hupe.mjs';

// (das echte HUD für die Navi-Zeile, Abschnitt 4: ui.js mit einer Attrappe des DOM)
installHud();
const { UI, ZWISCHEN_ZEILE } = await import('../src/ui/ui.js');

const N = Number(process.argv[2]) || 8;
const MIN = Number(process.argv[3]) || 60;
const KEIM = Number(process.env.KEIM) || 700;
// Grenzen (gemessen 19.12.2026: 1,6 je Stunde; 20.12.2026 nach R39-Z1 0,9 je Stunde, mit ZWISCHEN.chance 1 – Code-Audit 11
// R40-D1 – 1,3 je Stunde. Über 64 Streams, Keime 700–763: vor R39-Z1 0,95/h, danach 0,83/h, mit chance 1 1,22/h – die
// 1,6/h waren der Zufall der acht Keime)
// (nach: Mit wenigen Streams hängt die Rate am Keim – 19.12.2026 nach G7: 0,6/h, mit 24 Streams 0,8/h. Fällt sie aus den
// Grenzen, legt der Prüfstand bis zu so viele Streams nach, bevor er urteilt.)
// runde: so viele Minuten dauert eine Runde mit Zwischenstopp höchstens (4b)
const GRENZEN = { proStunde: [0.7, 3], proStream: 4, nach: 24, runde: 20 };

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    if (fails <= 25) console.log('  ✗ ' + msg);
  }
};
const fmt = (x, d = 0) => (Number.isFinite(x) ? x.toFixed(d).replace('.', ',') : '–');
const STIMME = /^([1-3])(!*| \1 \1)$/;
// (was der Rand sagt, wenn für einen Ladestopp die ausgerufene Abstimmung ausfällt)
const AUS_LADEN = '🛑 ' + fillTemplate(ZWISCHEN_TEXT.aus, { grund: ZWISCHEN_TEXT.grund.laden });

/**
 * Ein Stream mit den Prüfungen der Abschnitte 2 bis 5. verpassen: Der Wagen rollt am Brunnen des Zwischenstopps vorbei.
 * gebaut: Er beginnt in der Lage, in der gleich abgestimmt wird (seed ist ihre Nummer; null, wenn sie nicht entstand), und
 * endet mit der Ankunft am Ziel der Runde. vorher(S): was der Prüfstand an der Lage noch stellt.
 */
function stream(driver, seed, { verpassen = false, gebaut = false, vorher: stelle = null } = {}) {
  const S = gebaut ? zwischenlage(seed, { driver }) : makeStream({ driver, seed, endless: true, charge: true, live: true });
  if (!S) return null;
  if (stelle) stelle(S);
  const g = S.game;
  const nv = g.navi;
  const out = { stops: [], votes: 0, laden: new Set(), runden: [], verpasst: 0, fahrer: driver.name };
  let cur = null; // die laufende Abstimmung bzw. der Zwischenstopp bis zur Ankunft am Ziel
  let rundeT0 = g.t - g.eco.sinceArrival;
  let mitZw = false;
  let mitLaden = false; // lief in dieser Runde ein Ladestopp (g.charging)?
  // Gebote während der Abstimmung und bis zur Ankunft am Ziel
  const overbid = nv.overbid.bind(nv);
  nv.overbid = (...a) => {
    if (cur) ok(false, `Keim ${seed}: Gebot während des Zwischenstopps (${a[3] && a[3].name}, ${fmt(g.t)} s)`);
    return overbid(...a);
  };
  // (… und kein Geld für ein Gebot, auf welchem Weg auch immer – der Cent mehr geht nicht über overbid; ab Beginn der
  // Abstimmung: R26-G5-Antwort-4, Abschnitt 12)
  const earn = g.earn.bind(g);
  g.earn = (amount, label, o) => {
    if ((cur || g.zwVote) && label === 'Navi-Gebote') ok(false, `Keim ${seed}: ${fmt(amount, 2)} € Navi-Gebot ${g.zwVote ? 'während der Abstimmung' : 'während des Zwischenstopps'} (${fmt(g.t)} s)`);
    return earn(amount, label, o);
  };
  // die Wahl: was zur Wahl stand und wie gezählt wurde
  const wahl = g.zwischenWahl.bind(g);
  // (geplanter Ladestopp: Dann führt die Fahrt durch den Park, und ihre Zeit misst nicht den Umweg zum Brunnen)
  const laden = () => nv.trip.stop >= 0 || nv.trip.post >= 0;
  g.zwischenWahl = () => {
    const V = g.zwVote;
    // (die Fahrt zum Ziel der Runde, bevor der Brunnen ins Navi kommt – für den Umweg, Abschnitt 4)
    const vorher = V && !laden() ? nv.driveSecs() : NaN;
    wahl();
    if (!V) return;
    out.votes++;
    if (!g.zwischen) {
      // (ein Ladestopp, den der Fahrer während der Abstimmung einplant, geht vor, und der Rand sagt es: Abschnitt 9. Der
      // Fahrer dieser Streams sagt zu jedem Angebot von OMI ja – Rüttel 2, Keim 702, 23.12.2026: Es kam 7 s nach dem Ruf)
      const rand = S.log.toast.at(-1);
      out.laden.add(V);
      ok(laden() && rand && rand.text === AUS_LADEN, `Keim ${seed}: Abstimmung ohne Ergebnis (${fmt(g.t)} s, Stimmen ${V.stimmen.join('/')}, am Rand „${rand && rand.text}“)`);
      return;
    }
    const max = Math.max(...V.stimmen);
    const top = V.stimmen.map((k, i) => (k === max ? i : -1)).filter((i) => i >= 0);
    const spaet = (i) => V.zuletzt?.[i] ?? 0;
    const soll = top.reduce((a, b) => (spaet(b) > spaet(a) ? b : a), top[0]);
    ok(g.zwischen.t === V.opt[soll].t, `Keim ${seed}: gewählt ${g.zwischen.t.name}, die meisten Stimmen hatte ${V.opt[soll].t.name} (${V.stimmen.join('/')})`);
    // das Navi nennt sofort den Brunnen des Zwischenstopps, die Fahrt plant dorthin
    const z = g.zwischen.t;
    ok(nv.target === z && nv.trip.target === z.place && nv.label === z.goal && /^[\d.,]+ (km|m)$/.test(nv.distance), `Keim ${seed}: nach der Wahl zeigt das Navi „${nv.label} · ${nv.distance}“ statt ${z.goal}`);
    ok(nv.haupt === V.haupt && g.auction.phase === 'fest', `Keim ${seed}: nach der Wahl ist das Ziel der Runde nicht gemerkt oder nicht fest (${g.auction.phase})`);
    cur = { V, t: g.t, ort: z, haupt: V.haupt, folge: false, weiter: false, umweg: g.zwischen.umweg, vorher, zum: laden() ? NaN : nv.driveSecs() };
    out.stops.push(cur);
  };
  // nach dem Halt am Brunnen: die Fahrt zum Ziel der Runde (Abschnitt 4, Umweg)
  const weiter = g.zwischenWeiter.bind(g);
  g.zwischenWeiter = (verpasst) => {
    const z = cur;
    weiter(verpasst);
    if (z && !verpasst && !laden()) z.danach = nv.driveSecs();
  };
  // Ankunft am Ziel der Runde
  const arrive = g.onArrive.bind(g);
  g.onArrive = (e) => {
    if (cur) {
      ok(e.target === cur.haupt, `Keim ${seed}: angekommen in ${e.target && e.target.name}, Ziel der Runde war ${cur.haupt.name}`);
      ok(cur.weiter, `Keim ${seed}: in ${cur.haupt.name} angekommen, ohne dass es nach dem Zwischenstopp weiterging`);
      cur.an = g.t;
      cur = null;
    }
    out.runden.push({ min: (g.t - rundeT0) / 60, zw: mitZw, laden: mitLaden });
    rundeT0 = g.t;
    mitZw = false;
    mitLaden = false;
    return arrive(e);
  };
  if (verpassen) {
    const stopping = g.world.stopping;
    g.world.stopping = () => {
      if (g.zwischenHier()) {
        g.world.release();
        out.verpasst++;
        return false;
      }
      return stopping();
    };
  }
  // alle Abstimmungen, auch die, die vor dem Ruf ausfallen
  const rufe = new Map();
  let vorher = null;
  // die Navi-Zeile des echten HUD (ui.js): „📍 Neues Ziel: …“ steht nur für das Ziel, das das Navi gerade ansteuert –
  // nicht am Brunnen des Zwischenstopps für das Ziel der Runde (Code-Audit 11 R35-N1: dort hieß es mit der Ankunft am
  // Brunnen 3,6 s lang „📍 Neues Ziel: <Ziel der Runde>“, während die Folge begann). Jeder Weg, der naviNews ruft
  // (Gebot, Zuschlag, Glücksrad, Wahl, Ankunft am Brunnen, weiter zum Ziel, verpasst), läuft hier durch.
  const hud = new UI(document.createElement('div'));
  g.ui.naviNews = () => hud.naviNews();
  out.neuesZiel = 0;
  out.zumBrunnen = 0;
  for (let s = 0; s < (gebaut ? 2400 : MIN * 60); s++) {
    if ((gebaut && out.runden.length) || !S.step(1)) break;
    if (g.charging) mitLaden = true;
    hud.update(1, g);
    const zeile = hud.naviTarget.textContent;
    if (zeile.startsWith('📍 Neues Ziel: ')) {
      out.neuesZiel++;
      const t = nv.target;
      const name = zeile.slice('📍 Neues Ziel: '.length);
      ok(!!t && (name === t.goal || name === t.name), `Keim ${seed}: Navi-Zeile „${zeile}“, das Navi steuert ${t ? t.goal : 'kein Ziel'} an${g.zwischen && g.zwischen.folge ? ' (Folge am Zwischenstopp in ' + g.zwischen.t.name + ')' : ''} (${fmt(g.t)} s)`);
    }
    // auf dem Weg zum Brunnen des Zwischenstopps steht statt des Gebots „Zwischenstopp“ (das Gebot gilt dem Ziel der
    // Runde; Entscheidung des Eigentümers 20.12.2026 zu Code-Audit 11 R35, Frage 2), sonst bei jedem Ziel das Gebot
    if (nv.shown && nv.shown === nv.target) {
      const gebot = hud.naviBid.textContent;
      const zum = !!g.zwischen && nv.target === g.zwischen.t;
      if (zum) out.zumBrunnen++;
      ok(zum ? gebot.endsWith(ZWISCHEN_ZEILE) && !/Gebot/.test(gebot) : /Gebot /.test(gebot), `Keim ${seed}: Navi-Zeile „${zeile}${hud.naviKm.textContent}${gebot}“ ${zum ? 'auf dem Weg zum Zwischenstopp' : 'zum Ziel ' + nv.target.name} (${fmt(g.t)} s)`);
    }
    const V = g.zwVote;
    if (V && V !== vorher) {
      rufe.set(V, { t0: g.t });
      // (jeder Umweg zur Wahl passt in ZWISCHEN.takt, die ganze Runde seit der letzten Ankunft gerechnet, samt Halt – bis
      // zu eine Sekunde nach dem Beginn der Abstimmung gemessen)
      const rest = ZWISCHEN.takt - ZWISCHEN.halt - (g.t - rundeT0) - nv.driveSecs();
      for (const o of V.opt) ok(o.umweg <= rest + 3, `Keim ${seed}: ${o.t.name} steht mit ${fmt(o.umweg)} s Umweg zur Wahl, der Runde bleiben ${fmt(rest)} s (seit ${fmt(g.t - rundeT0)} s unterwegs)`);
    }
    vorher = V;
    // (nie ausgerufen, aber noch da: Länger als SYNC_CODE.warten + stale wartet kein Ruf – sonst hängt sie, und mit ihr
    // ruhen die Gebote für immer; Code-Audit 11 R24-D1, Abschnitt 8. Gezählt ab dem Ende einer Szene: Während einer
    // Szene wartet der Ruf auf ihr Ende – Entscheidung des Eigentümers 19.12.2026, G5, Abschnitt 9)
    const R = V && rufe.get(V);
    if (R && (g.tv || g.charging || g.automat)) R.t0 = g.t;
    if (R && !R.haengt && V.ende === Infinity && g.t - R.t0 > SYNC_CODE.warten + SYNC_CODE.stale + 2) {
      R.haengt = true;
      ok(false, `Keim ${seed}: Abstimmung seit ${fmt(g.t - R.t0)} s nicht ausgerufen und nicht entfallen`);
    }
    if (cur && g.zwischen && g.zwischen.folge) cur.folge = true;
    // am Brunnen des Zwischenstopps (Halt und Folge) bleibt das Ziel der Runde das Ziel: Navi-Zeile, Pause-Karte und
    // roter Balken nennen es samt Bieter – nicht „Wohin geht die Reise? Gleich kommt das erste Gebot …“ (Code-Audit 11
    // R30-W1: zwischen zwischenAn und weiterZumZiel waren target und stopping leer, die Zeile sagte ein erstes Gebot an,
    // das nie kam)
    // (geprüft je Zwischenstopp einmal in der Folge, und in jeder Sekunde davor, ob es schon fehlt)
    if (nv.haupt && cur && !cur.zeile) {
      const sc = nv.screen();
      // (… und das Kärtchen unten auf dem Mittelbildschirm, das ohne Ziel der Fahrt sc.wait zeigt, navview.js drawBottom:
      // nicht „⏳ Gleich kommt das erste Gebot …“ – Code-Audit 11 R35-N2)
      const karte = nv.trip.target >= 0 || sc.wait === '⛲ ' + nv.haupt.goal || (!!nv.stopping && sc.wait === '⛲ Ziel erreicht: ' + nv.stopping.goal);
      const gut = !!nv.shown && (nv.target || nv.stopping || nv.shown === nv.haupt) && nv.label !== 'noch offen' && !!sc.bidder && karte;
      if (!gut || (g.zwischen && g.zwischen.folge)) {
        cur.zeile = true;
        ok(gut, `Keim ${seed}: während des Zwischenstopps in ${g.zwischen && g.zwischen.t.name} (${g.zwischen && g.zwischen.folge ? 'Folge' : 'unterwegs'}) zeigt die Navi-Zeile „${nv.shown ? nv.label : nv.waitLine}“${karte ? '' : `, das Kärtchen „${sc.wait}“`} ohne das Ziel der Runde ${nv.haupt.name} (${fmt(g.t)} s)`);
      }
    }
    if (cur && !cur.weiter && !g.zwischen && nv.target === cur.haupt) {
      cur.weiter = true;
      ok(nv.trip.target === cur.haupt.place && nv.label === cur.haupt.goal && !nv.haupt, `Keim ${seed}: nach dem Zwischenstopp zeigt das Navi „${nv.label}“, die Fahrt plant nach ${places[nv.trip.target] && places[nv.trip.target].name} statt ${cur.haupt.name}`);
      mitZw = true;
    }
  }
  out.log = S.log;
  out.g = g;
  out.rufe = rufe;
  out.offen = cur;
  return out;
}

const fahrer = [DRIVERS.mittel, DRIVERS.zuegig, DRIVERS.gemuetlich, DRIVERS.troedler];
const t0 = Date.now();
const runs = [];
for (let n = 0; n < N; n++) runs.push({ seed: KEIM + n, ...stream(fahrer[n % 4], KEIM + n) });
const rate = () => runs.reduce((s, r) => s + r.stops.length, 0) / runs.length / (MIN / 60);
const nachN = runs.length;
while (runs.length < Math.max(N, GRENZEN.nach) && rate() < GRENZEN.proStunde[0]) {
  const n = runs.length;
  runs.push({ seed: KEIM + n, ...stream(fahrer[n % 4], KEIM + n) });
}
if (runs.length > nachN) console.log(`  (Rate knapp: ${runs.length - nachN} Streams nachgelegt)`);

// --- 1. Wie oft ------------------------------------------------------------------------------------------------------
console.log('1. Wie oft:');
const alle = runs.reduce((s, r) => s + r.stops.length, 0);
const proStunde = rate();
ok(proStunde >= GRENZEN.proStunde[0] && proStunde <= GRENZEN.proStunde[1], `${fmt(proStunde, 1)} Zwischenstopps je Stunde (erlaubt ${GRENZEN.proStunde.join(' bis ')})`);
for (const r of runs) ok(r.stops.length <= GRENZEN.proStream, `Keim ${r.seed}: ${r.stops.length} Zwischenstopps in einem Stream`);
console.log(`  ${alle} Zwischenstopps in ${runs.length} Streams zu ${MIN} min (${fmt(proStunde, 1)}/h), je Stream ${runs.map((r) => r.stops.length).join(', ')}`);

// --- 2. und 3. Die Wahl und die Stimmen ----------------------------------------------------------------------------
console.log('2./3. Wahl und Stimmen:');
let stimmen = 0;
let uneinig = 0;
// (die Zeilen des Chats während der Abstimmung, die sagen, dass er sich nicht einig ist – ohne ihre Stichworte)
const UNEINIG = ZWISCHEN_TEXT.chat.filter((l) => /nicht einig/.test(l)).map((l) => (l[0] === '[' ? l.slice(l.indexOf(']') + 2) : l));
for (const r of runs) {
  ok(!r.log.chat.some((c) => /mini adam/i.test(c.name || '')), `Keim ${r.seed}: Mini Adam schreibt im Chat`);
  for (const z of r.stops) {
    const { V } = z;
    ok(V.opt.length >= 2 && V.opt.length <= ZWISCHEN.optionen, `Keim ${r.seed}: ${V.opt.length} Brunnen zur Wahl`);
    const namen = V.opt.map((o) => o.t.name);
    const ruf = fillTemplate(ZWISCHEN_TEXT.ruf[V.opt.length > 2 ? 1 : 0], { a: namen[0], b: namen[1], c: namen[2] });
    const said = r.log.say.find((x) => x.text === ruf && x.t >= V.t0 - 1);
    ok(said && said.voice === 'adam', `Keim ${r.seed}: Ruf „${ruf}“ nicht mit Mini Adams Stimme`);
    for (let i = 0; i < V.opt.length; i++) {
      const o = V.opt[i];
      const p = o.t.place;
      ok(!/\(Rasthof\)/.test(places[p].name), `Keim ${r.seed}: Rasthof ${places[p].name} zur Wahl`);
      ok(p !== V.haupt.place, `Keim ${r.seed}: das Ziel selbst zur Wahl`);
      ok(o.umweg <= ZWISCHEN.umweg + 0.5, `Keim ${r.seed}: ${o.t.name} mit ${fmt(o.umweg)} s Umweg`);
      ok(o.anteil >= ZWISCHEN.anteil[0] && o.anteil <= ZWISCHEN.anteil[1], `Keim ${r.seed}: ${o.t.name} bei ${fmt(100 * o.anteil)} % des Wegs`);
      if (i) ok(o.anteil - V.opt[i - 1].anteil >= 0.04 - 1e-9, `Keim ${r.seed}: ${o.t.name} und ${V.opt[i - 1].t.name} liegen fast gleich weit`);
    }
    // die Stimmen: Zahlen im Chat zwischen Ruf und Ergebnis
    if (!said) continue;
    const st = r.log.chat.filter((c) => c.t >= said.t && c.t <= z.t + 0.5 && STIMME.test(c.text));
    stimmen += st.length;
    ok(st.length >= ZWISCHEN.stimmen[0] - 1, `Keim ${r.seed}: nur ${st.length} Stimmen`);
    const wer = new Set(st.map((c) => c.name));
    ok(wer.size >= st.length - 1, `Keim ${r.seed}: ${st.length} Stimmen von ${wer.size} Zuschauern`);
    ok(st.every((c) => Number(c.text[0]) <= V.opt.length), `Keim ${r.seed}: Stimme für eine Zahl, die nicht zur Wahl stand`);
    // (der Ruf dauert im Prüfstand Textlänge/14 Sekunden, danach der Delay des Streams)
    const frueh = said.t + Math.max(1.2, ruf.length / 14) + SYNC_CODE.delay[0] - 0.5;
    ok(st.every((c) => c.t >= frueh), `Keim ${r.seed}: Stimme schon ${fmt(Math.min(...st.map((c) => c.t)) - said.t, 1)} s nach dem Ruf`);
    const n = V.stimmen.reduce((a, b) => a + b, 0);
    ok(n === st.length, `Keim ${r.seed}: ${n} Stimmen gezählt, ${st.length} im Chat`);
    // „Der Chat ist sich wieder nicht einig“ nur, wenn im Chat schon für zwei Brunnen gestimmt wurde (Code-Audit 11
    // R40-C2, 20.12.2026: Die Zeile kam auch, wenn bis dahin alle dieselbe Zahl geschrieben hatten – „2“, „2!“, „2 2 2“)
    for (const c of r.log.chat.filter((x) => x.t >= said.t && x.t <= z.t + 0.5 && UNEINIG.includes(x.text))) {
      const i = r.log.chat.indexOf(c);
      const zahlen = new Set(st.filter((x) => r.log.chat.indexOf(x) < i).map((x) => x.text[0]));
      uneinig++;
      ok(zahlen.size >= 2, `Keim ${r.seed}: „${c.text}“ bei ${fmt(c.t)} s, bis dahin nur Stimmen für ${[...zahlen].join(', ') || 'niemanden'}`);
    }
  }
  // Abstimmungen ohne Ergebnis: nur, wenn sie ausfielen, bevor Mini Adam sie ausrief (oder für einen Ladestopp, oben geprüft)
  for (const [V] of r.rufe) {
    if (r.laden.has(V) || r.stops.some((z) => z.V === V)) continue;
    const namen = V.opt.map((o) => o.t.name);
    const ruf = fillTemplate(ZWISCHEN_TEXT.ruf[V.opt.length > 2 ? 1 : 0], { a: namen[0], b: namen[1], c: namen[2] });
    const said = r.log.say.find((x) => x.text === ruf && x.t >= V.t0 - 1);
    const ende = r.g.t >= MIN * 60 - ZWISCHEN.abstimmung - 30;
    ok(!said || ende, `Keim ${r.seed}: Mini Adam rief die Abstimmung bei ${fmt(said && said.t)} s aus, ein Ergebnis kam nie`);
  }
}
ok(UNEINIG.length >= 1, 'keine Zeile „nicht einig“ in ZWISCHEN_TEXT.chat – sucht die Prüfung noch richtig?');
// (… und gezielt, weil die Streams oben nur wenige Abstimmungen haben: die Zeile zur Halbzeit, wie ziel.js
// zwischenStimmen sie zieht, je 300-mal bei einstimmigem Stand – nie „nicht einig“ – und bei zwei Brunnen mit Stimmen)
{
  const g = makeStream({ driver: DRIVERS.mittel, seed: 5, endless: true }).game;
  const halbzeit = (stimmen) => {
    g.zwVote = { opt: stimmen.map(() => ({})), stimmen, letzte: -1, ende: Infinity, t0: g.t };
    let n = 0;
    for (let k = 0; k < 300; k++) if (UNEINIG.includes(g.chatLine(ZWISCHEN_TEXT.chat))) n++;
    g.zwVote = null;
    return n;
  };
  for (const st of [[5, 0], [0, 4], [0, 0, 6], [0, 0]]) ok(!halbzeit(st), `Halbzeit bei ${st.join('/')} Stimmen: „${UNEINIG[0]}“`);
  ok(halbzeit([4, 2]) > 0 && halbzeit([1, 0, 3]) > 0, `Gegenprobe: bei 4/2 und 1/0/3 Stimmen nie „${UNEINIG[0]}“`);
}
console.log(`  ${stimmen} Stimmen, ${runs.reduce((s, r) => s + r.rufe.size, 0)} Abstimmungen begonnen, ${alle} mit Ergebnis, ${runs.reduce((s, r) => s + r.laden.size, 0)} für einen Ladestopp ausgefallen; „nicht einig“ ${uneinig}× gegen die Stimmen davor geprüft`);

// --- 4. Die Runde ----------------------------------------------------------------------------------------------------
// 3b. Gleichstand zwischen zweien, und die letzte Nachricht galt dem dritten: Von den beiden gewinnt der mit der späteren
// Stimme, und der Rand behauptet nicht, die letzte Nachricht habe entschieden. (30.12.2026: Es gewann der erste der Liste)
console.log('3b. Gleichstand, die letzte Stimme galt dem dritten:');
{
  let gebaut = 0;
  for (let nr = 0; nr < 12 && gebaut < 2; nr++) {
    const S = zwischenlage(nr, {});
    if (!S) continue;
    const g = S.game;
    for (let i = 0; i < 400 && !(g.zwVote && g.zwVote.ende < Infinity); i++) S.step(0.25);
    const V = g.zwVote;
    if (!V || V.opt.length < 3) continue;
    gebaut++;
    for (const [stimmen, zuletzt, letzte, soll, text] of gebaut === 1
      ? [[[3, 3, 1], { 0: 5, 1: 6, 2: 7 }, 2, 1, ZWISCHEN_TEXT.gleich]]
      : [[[3, 1, 3], { 0: 7, 1: 5, 2: 6 }, 0, 0, ZWISCHEN_TEXT.knapp]]) {
      Object.assign(V, { stimmen, zuletzt, letzte });
      const n = S.log.toast.length;
      g.zwischenWahl();
      const rand = S.log.toast.slice(n).find((t) => t.key === 'zwischen');
      const ort = V.opt[soll].t;
      ok(g.zwischen?.t === ort, `Gleichstand ${stimmen.join('/')}, zuletzt Brunnen ${letzte + 1}: gewählt ${g.zwischen?.t.name} statt ${ort.name}`);
      ok(!!text && rand?.text === '🛑 ' + fillTemplate(text, { ort: ort.name }), `Gleichstand ${stimmen.join('/')}, zuletzt Brunnen ${letzte + 1}: Am Rand steht „${rand?.text}“`);
    }
  }
  ok(gebaut === 2, `Gleichstand mit drei Brunnen: nur ${gebaut} von 2 Lagen gebaut`);
}

console.log('4. Die Runde:');
let folgen = 0;
for (const r of runs) {
  for (const z of r.stops) {
    if (z === r.offen && r.g.t - z.t < 25 * 60) continue; // (der Stream endete, bevor das Ziel erreicht war)
    ok(z.folge, `Keim ${r.seed}: keine Folge am Zwischenstopp ${z.ort.name}`);
    ok(z.weiter, `Keim ${r.seed}: nach ${z.ort.name} ging es nicht weiter zu ${z.haupt.name}`);
    ok(z.an > 0, `Keim ${r.seed}: Ziel ${z.haupt.name} nach dem Zwischenstopp in ${z.ort.name} nie erreicht`);
    const tv = r.log.tv.find((e) => e.t >= z.t && e.name === z.ort.name);
    ok(!!tv, `Keim ${r.seed}: BrunnenTV in ${z.ort.name} fehlt`);
    if (tv) folgen++;
    const weiter = fillTemplate(ZWISCHEN_TEXT.weiter, { ziel: z.haupt.name });
    ok(r.log.say.some((x) => x.t >= z.t && x.text === weiter), `Keim ${r.seed}: OMI sagt nicht „${weiter}“`);
  }
  const album = (r.g.save.album && r.g.save.album.list) || [];
  ok(album.length > 0 || !r.stops.length, `Keim ${r.seed}: Album leer`);
  for (const z of r.stops) {
    if (!z.folge) continue;
    const key = places[z.ort.place].key;
    ok(album.some((e) => e.p === key && e.w === 1), `Keim ${r.seed}: ${z.ort.name} nicht als Folge unterwegs im Album`);
  }
}
// (der Umweg, mit dem der Brunnen zur Wahl stand, ist der, den die Fahrt fährt: Fahrt zum Brunnen bei der Wahl plus
// Fahrt vom Brunnen zum Ziel der Runde, weniger der Fahrt zum Ziel der Runde vor der Wahl – im Tempo des Navis, ohne
// geplanten Ladestopp; UMWEG_LUFT für die paar Meter, die der Wagen neben dem Brunnen hält. Bis zum 22.12.2026 60 s: Die
// Weiterfahrt hinter dem Brunnen schätzte die Karte, gemessen meist +11 bis +35 s, in einem von 30 Fällen mehr als 60 s
// (Rüttel 1, Keim 704: Bad Hersfeld stand mit 84 s zur Wahl, gefahren wurden 154 s); seitdem rechnet sie die Fahrt.
// Code-Audit 11 R33-Z1: Keim 721 hatte eben an der Ladesäule in Fulda geladen, Kirchheim stand mit 136 s Umweg zur
// Wahl, gefahren waren es 372 s – die Karte rechnete ab dem Knoten des Orts in jede Richtung, die Fahrt nicht.
// Code-Audit 11 R39-Z1: Keim 704 (mittel, seit R36-V1 den Verkehr anders würfelt) verließ einen Ladepark bei Bamberg,
// Coburg stand mit 184 s Umweg zur Wahl; 18 s nach dem Ruf legte die Fahrt am Knoten hinter dem Zubringer die
// Weiterfahrt zum Ziel fest, gefahren waren es 523 s – der Umweg galt beim Ruf, nicht bei der Wahl)
const UMWEG_LUFT = 5;
let umwegMax = -Infinity;
for (const r of runs) {
  for (const z of r.stops) {
    if (!Number.isFinite(z.vorher) || !Number.isFinite(z.zum) || !Number.isFinite(z.danach)) continue;
    const echt = z.zum + z.danach - z.vorher;
    umwegMax = Math.max(umwegMax, echt - Math.max(0, z.umweg));
    ok(echt <= Math.max(0, z.umweg) + UMWEG_LUFT, `Keim ${r.seed}: ${z.ort.name} stand mit ${fmt(z.umweg)} s Umweg zur Wahl, gefahren ${fmt(echt)} s (${fmt(z.vorher)} s zum Ziel vorher, ${fmt(z.zum)} s zum Brunnen, ${fmt(z.danach)} s danach)`);
  }
}
console.log(`  Umweg: gefahren höchstens ${fmt(umwegMax)} s mehr als zur Wahl genannt`);
// (die Prüfung der Navi-Zeile oben, R35-N1, hat auch etwas gesehen: Sekunden mit „📍 Neues Ziel: …“)
const neu = runs.reduce((n, r) => n + r.neuesZiel, 0);
ok(neu > 0, 'Navi-Zeile: nie „📍 Neues Ziel: …“ gesehen – die Prüfung liest das HUD nicht');
console.log(`  Navi-Zeile: ${neu} Sekunden „📍 Neues Ziel: …“ gegen das Ziel des Navis geprüft`);
const zumBrunnen = runs.reduce((n, r) => n + r.zumBrunnen, 0);
ok(zumBrunnen > 0, 'Navi-Zeile: nie auf dem Weg zu einem Zwischenstopp gelesen');
console.log(`  Navi-Zeile: ${zumBrunnen} Sekunden auf dem Weg zum Zwischenstopp „· ${ZWISCHEN_ZEILE}“ statt des Gebots`);
{
  // (wie lange die Runden dauern, nur zum Ansehen: Zügige und mittlere Fahrer laden in fast jeder solchen Runde, und die
  // zählt nicht. Bis zum 22.12.2026 urteilte der Prüfstand hier, über den Anteil langer Runden ohne Ladestopp – in der
  // Rüttel-Probe dreimal 0 von 0, die Prüfung konnte nicht anschlagen. Jetzt: Abschnitt 4b)
  const laenge = (l) => (l.length ? `${l.length}, längste ${fmt(Math.max(...l.map((x) => x.min)), 1)} min` : '0');
  const alleZw = runs.flatMap((r) => r.runden.slice(1).filter((x) => x.zw));
  console.log(`  ${folgen} Folgen am Zwischenstopp · Runden mit Zwischenstopp ohne Ladestopp ${laenge(alleZw.filter((x) => !x.laden))} · mit Ladestopp ${laenge(alleZw.filter((x) => x.laden))}`);
  // (4b lässt Runden mit Ladestopp weg: Sieht der Prüfstand sie auch?)
  ok(runs.some((r) => r.runden.some((x) => x.laden)), 'keine Runde mit Ladestopp gesehen – die Ausnahme der 20 Minuten liest g.charging nicht');
}

// --- Die Lagen der Abschnitte 4b bis 17 ---------------------------------------------------------------------------------
// (gebaut, nicht gesucht: tools/lib/zwischenlage.mjs. Bis zum 22.12.2026 fuhr jeder Fall Streams von Sekunde 0 an ab, bis
// zu zwanzig je Fall, bis eine Abstimmung kam; mit verschobenem Zufall kam bei vier Fällen nie eine, und einmal brauchte
// der Prüfstand über 15 Minuten.)
/**
 * Prüft einen Fall in n verschiedenen Lagen: pruefe(nr) → { gebaut, fehler } (oder null), zeile(r): was er dazu sagt. Jede
 * Lage muss entstehen; höchstens so viele wie verlangt dürfen ausfallen (etwa, weil der Chat dort nur zwei fast gleich
 * lange Umwege zur Wahl hat, Abschnitt 17), dann kommt die nächste dran.
 */
function inLagen(abschnitt, titel, n, pruefe, zeile = () => '') {
  let gebaut = 0;
  for (let k = 0; k < 2 * n && gebaut < n; k++) {
    const nr = KEIM + 20 * abschnitt + k;
    const r = pruefe(nr);
    if (!r || !r.gebaut) continue;
    gebaut++;
    const wo = `${titel ? titel + ', ' : ''}Lage ${nr}`;
    for (const f of r.fehler) ok(false, `${wo}: ${f}`);
    console.log(`  ${wo}: ${zeile(r)}${r.fehler.length ? r.fehler[0] : 'gut'}`);
  }
  ok(gebaut === n, `${titel || 'Abschnitt ' + abschnitt}: ${gebaut} von ${n} Lagen gebaut`);
}

/** Dieses eine Mal beginnt die Abstimmung ganz sicher, wenn sie darf (gewürfelt wird sie zu ZWISCHEN.chance). */
function sicher(tick) {
  const random = Math.random;
  Math.random = () => 0;
  try {
    tick();
  } finally {
    Math.random = random;
  }
}

/**
 * Eine Szene, wie das Spiel sie sieht (automat bzw. charging, je ein Getter auf kaugummi.run bzw. akku.charging): Sie läuft,
 * solange an gesetzt ist. Der Wagen steht dabei wie am Automaten und an der Säule. (Bis zum 22.12.2026 fuhr er im
 * Prüfstand weiter, und Brunnen fielen unterwegs weg.)
 */
function szene(S, name) {
  const g = S.game;
  const proto = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(g), name).get;
  const z = { an: false };
  Object.defineProperty(g, name, { get: () => z.an || proto.call(g), configurable: true });
  const update = g.update.bind(g);
  g.update = (dt, ctl, kamera) => {
    if (z.an) {
      g.player.speed = 0;
      ctl.throttle = 0;
      ctl.brake = 1;
    }
    return update(dt, ctl, kamera);
  };
  return z;
}

/**
 * Die Abstimmung beginnt, sobald sie darf (bereit), und Mini Adam ruft sie aus. vorher(g): im Bild davor. Liefert sie, oder
 * null.
 */
function abstimmung(S, vorher = null) {
  const g = S.game;
  const tick = g.zwischenTick.bind(g);
  let V = null;
  g.zwischenTick = () => {
    if (V || !bereit(g)) return tick();
    if (vorher) vorher(g);
    sicher(tick);
    V = g.zwVote;
  };
  for (let s = 0; s < 60 && !V; s++) if (!S.step(1)) return null;
  // (Mini Adam ruft aus, sobald niemand spricht: höchstens SYNC_CODE.warten Sekunden)
  for (let s = 0; s < 4 * SYNC_CODE.warten && V && g.zwVote === V && V.ende === Infinity; s++) if (!S.step(0.25)) return null;
  return V && g.zwVote === V && V.ende !== Infinity ? V : null;
}

// --- 4b. Wie lange die Runde dauert ------------------------------------------------------------------------------------
// Gebaut am Rand des Takts: Die Runde ist schon so lange unterwegs, dass der längste Umweg gerade noch passt, und für ihn
// stimmt der Chat. Jede einzelne Runde bleibt unter GRENZEN.runde Minuten, vom Ziel davor bis zum nächsten (ohne
// Ladestopp: In der Lage reicht der Akku, meist auch bis zum Ziel).
// Und zu spät: Ist die Runde so lange unterwegs, dass kein Umweg mehr passt, stimmt der Chat nicht ab.
console.log('4b. Wie lange die Runde dauert:');
function rundenlaenge(driver, nr) {
  const amRand = (S) => {
    const g = S.game;
    g.eco.sinceArrival += g.zwischenRest() - S.lage.umwege.at(-1) - 5;
    const wahl = g.zwischenWahl.bind(g);
    g.zwischenWahl = () => {
      const V = g.zwVote;
      const lang = V && Math.max(...V.opt.map((o) => o.umweg));
      if (V) V.stimmen = V.opt.map((o) => (o.umweg === lang ? 9 : 1));
      wahl();
    };
  };
  const r = stream(driver, nr, { gebaut: true, vorher: amRand });
  if (!r || !r.stops.length) return null;
  const { ort, haupt } = r.stops[0];
  const R = r.runden[0];
  if (R && (!R.zw || R.laden)) return null;
  const fehler = [];
  if (!R) fehler.push(`${haupt.name} nach 40 Minuten nicht erreicht`);
  else if (R.min > GRENZEN.runde) fehler.push(`die Runde nach ${haupt.name} mit Zwischenstopp in ${ort.name} dauert ${fmt(R.min, 1)} min (höchstens ${GRENZEN.runde})`);
  return { gebaut: true, fehler, min: R ? R.min : NaN };
}
for (const driver of [DRIVERS.zuegig, DRIVERS.mittel]) inLagen(4, driver.name, 3, (nr) => rundenlaenge(driver, nr), (r) => `${fmt(r.min, 1)} min, `);
function zuSpaet(nr) {
  const S = zwischenlage(nr);
  if (!S || !bereit(S.game)) return null;
  const g = S.game;
  const fehler = [];
  g.eco.sinceArrival += g.zwischenRest() - S.lage.umwege[0] + 5;
  const rest = g.zwischenRest();
  for (let s = 0; s < 20 && !fehler.length; s++) {
    if (!S.step(1)) break;
    if (g.zwVote) fehler.push(`Abstimmung über ${g.zwVote.opt.map((o) => `${o.t.name} (${fmt(o.umweg)} s Umweg)`).join(', ')}, der Runde bleiben ${fmt(rest)} s`);
  }
  return { gebaut: true, fehler, rest, kurz: S.lage.umwege[0] };
}
inLagen(4, 'zu spät', 3, zuSpaet, (r) => `der Runde bleiben ${fmt(r.rest)} s, der kürzeste Umweg braucht ${fmt(r.kurz)}, `);

// --- 5. Verpasst -----------------------------------------------------------------------------------------------------
console.log('5. Verpasst:');
inLagen(
  5,
  '',
  2,
  (nr) => {
    const r = stream(DRIVERS.mittel, nr, { gebaut: true, verpassen: true });
    const z = r && r.stops[0];
    if (!z || !r.verpasst) return null;
    const fehler = [];
    const text = fillTemplate(ZWISCHEN_TEXT.verpasst, { ziel: z.haupt.name });
    if (!r.log.say.some((x) => x.t >= z.t && x.text === text)) fehler.push(`OMI sagt nicht „${text}“`);
    // (bis zur Ankunft am Ziel der Runde: Danach darf der Ort wie jeder andere wieder Navi-Ziel werden – mit dem Zufall
    // von PR 277 bot der Chat eine Runde später auf Volkmarsen, und die Folge dort war eine ganz normale)
    if (r.log.tv.some((e) => e.t >= z.t && e.t <= (z.an ?? Infinity) && e.name === z.ort.name)) fehler.push(`trotzdem BrunnenTV in ${z.ort.name}`);
    if (!z.weiter || !(z.an > 0)) fehler.push(`${z.haupt.name} danach nicht angesteuert oder nicht erreicht`);
    return { gebaut: true, fehler, ort: z.ort.name, ziel: z.haupt.name };
  },
  (r) => `an ${r.ort} vorbei, weiter nach ${r.ziel}, `,
);

// --- 6. Die Wette aufs Navi-Ziel ---------------------------------------------------------------------------------------
// (Code-Audit 11 R23-D1: Steht der Brunnen des Zwischenstopps im Navi, bietet der Chat die Wette aufs Ziel an – „Schaffst
// du es in … nach …?“. Dort zählt das Navi keine Ankunft, und danach steht wieder das Ziel der Runde im Navi: Die Wette
// platzte immer, auch wer rechtzeitig am Brunnen stand. Jetzt gewinnt der Halt am Brunnen sie, Vorbeirollen verliert.)
console.log('6. Wette aufs Ziel am Zwischenstopp:');
function wette(nr, verpassen) {
  const S = zwischenlage(nr);
  if (!S) return null;
  const g = S.game;
  const nv = g.navi;
  const r = { gebaut: false, fehler: [] };
  let gesetzt = null;
  let aus = null;
  let vorbei = false;
  if (verpassen) {
    const stopping = g.world.stopping;
    g.world.stopping = () => {
      if (g.zwischenHier()) {
        g.world.release();
        vorbei = true;
        return false;
      }
      return stopping();
    };
  }
  const finish = g.wetten.finish.bind(g.wetten);
  g.wetten.finish = (how) => {
    if (gesetzt && !aus) aus = { how, t: g.t };
    return finish(how);
  };
  for (let s = 0; !aus && s < 2400; s++) {
    if (!S.step(1)) break;
    // die Lage: unterwegs zum Brunnen des Zwischenstopps, das Angebot passt (WETTEN.ziel.ok) – angeboten wie in
    // Wetten.update, angenommen mit der Hupe
    if (gesetzt || !g.zwischen || g.zwischen.folge || nv.target !== g.zwischen.t || !WETTEN.ziel.ok(g)) continue;
    if (g.wetten.bet) g.wetten.bet = null;
    const w = WETTEN.ziel.make(g, Math.random);
    // (die Frist dreifach: Geprüft wird, was am Brunnen entscheidet, nicht das Tempo des Fahrers. Mit der echten Frist
    // verlor Keim 703 die Wette auf Fulda ehrlich – 50 s mit 80 km/h durch eine Baustelle, die Uhr lief 2400 statt der
    // geschätzten 2010 s, die Frist war 2250 s; R25-Z1)
    w.secs *= 3;
    g.wetten.offer = { kind: 'ziel', w, name: 'Prüfstand', text: fillTemplate(WETTEN_LINES.text.ziel, w), until: g.t + 30 };
    // (die Hupe gilt zuerst, wer gegrüßt werden will)
    hupeFrei(g);
    if (!g.wetten.horn()) r.fehler.push(`Wette auf ${w.ort} nicht angenommen`);
    gesetzt = { ort: w.ort, t: g.t };
  }
  if (!gesetzt || (verpassen && !vorbei)) return null;
  r.gebaut = true;
  r.ort = gesetzt.ort;
  r.how = aus ? aus.how : 'nie entschieden';
  const soll = verpassen ? 'lost' : 'won';
  if (r.how !== soll) r.fehler.push(`Wette auf den Zwischenstopp ${r.ort} ${verpassen ? 'vorbeigerollt' : 'mit Halt'}: ${r.how} statt ${soll}`);
  return r;
}
for (const verpassen of [false, true]) inLagen(6, verpassen ? 'vorbei' : 'Halt', 2, (nr) => wette(nr, verpassen), (r) => `${r.ort} → ${r.how}, `);

// --- 7. Nichts ändert das Ziel während der Abstimmung -------------------------------------------------------------
// (Code-Audit 11 R23-D2: Ein Glücksrad, das während der Abstimmung fällig wurde oder schon drehte, ein ausstehendes
// Gegengebot auf Siegen, ein Gebot, das im Bild fällig war, in dem die Abstimmung begann – jedes stellte das Navi um,
// und die Abstimmung endete ohne Ergebnis, nachdem Mini Adam sie ausgerufen und der Chat abgestimmt hatte.)
// Gebaut wird je Fall die Lage, in der sonst alles für eine Abstimmung passt (bereit); geprüft: Zwischen Beginn und
// Ergebnis der Abstimmung fällt kein Gebot, dreht kein Glücksrad und steht kein anderes Ziel im Navi, und jede
// ausgerufene Abstimmung endet mit einem Ergebnis.
console.log('7. Nichts ändert das Ziel während der Abstimmung:');
function stoerung(fall, nr) {
  const S = zwischenlage(nr, { zwei: fall === 'siegen' });
  if (!S) return null;
  const g = S.game;
  const nv = g.navi;
  const r = { gebaut: false, votes: 0, fehler: [] };
  // (das Glücksrad kommt erst nach zehn Brunnen und nur mit je gebotenen Orten: tools/lib/gluecksrad.mjs)
  if (fall.startsWith('rad')) vielfahrer(g);
  const overbid = nv.overbid.bind(nv);
  nv.overbid = (...a) => {
    if (g.zwVote) r.fehler.push(`Gebot während der Abstimmung: ${a[1]} → ${a[3] && a[3].name}`);
    return overbid(...a);
  };
  const wahl = g.zwischenWahl.bind(g);
  g.zwischenWahl = () => {
    const v = g.zwVote;
    wahl();
    if (!v || v.ende === Infinity) return;
    r.votes++;
    if (!g.zwischen) r.fehler.push(`ausgerufen, ohne Ergebnis (Stimmen ${v.stimmen.join('/')}, Ziel ${nv.target && nv.target.name}, Ziel der Runde ${v.haupt.name})`);
  };
  const tick = g.zwischenTick.bind(g);
  const random = Math.random;
  let siegen = 0;
  let nachher = null;
  const navi = g.updateNavi.bind(g);
  g.updateNavi = (dt) => {
    try {
      navi(dt);
    } finally {
      if (nachher) nachher();
      nachher = null;
    }
    if (g.zwVote && g.memes.rad && !r.beides) {
      r.beides = true;
      r.fehler.push('das Glücksrad dreht, während der Chat abstimmt');
    }
  };
  g.zwischenTick = () => {
    if (siegen) {
      // (in den Bildern nach dem Siegen-Gebot: Zu diesem Ziel würde die Abstimmung jetzt beginnen, stünde nicht das
      // Gegengebot aus)
      if (siegen === 3) r.gebaut = nv.target === S.lage.zweites && bereit(g);
      sicher(tick);
      siegen = g.zwVote ? 0 : siegen - 1;
      return;
    }
    if (r.gebaut || !bereit(g)) return tick();
    if (fall === 'rad') {
      // das Glücksrad wird fällig und beginnt zu drehen, bevor die Abstimmung beginnen würde (kurz vor einer Ausfahrt des
      // Navis wartet es: dann im nächsten Bild)
      g.T.bid = Math.min(g.T.bid, 30);
      r.gebaut = !!radFaellig(g);
      if (r.gebaut) sicher(tick);
      return;
    }
    if (fall === 'gebot') {
      // im Bild, in dem die Abstimmung beginnt, ist das nächste Gebot fällig
      g.T.bid = 0;
      sicher(tick);
      r.gebaut = !!g.zwVote;
      return;
    }
    if (fall === 'siegen') {
      // das Siegen-Gebot fällt (das Gegengebot kommt 2,2 s später), in den Bildern danach würde die Abstimmung beginnen.
      // (Siegen selbst liegt von hier meist weit über den Takt hinaus: Das zweite Ziel der Lage, zu dem auch abgestimmt
      // werden darf, spielt Siegen – special, wie updateNavi es unter den Orten zur Wahl sucht)
      const s = S.lage.zweites;
      s.special = 'siegen';
      g.bidTargets = () => [s];
      g.T.bid = 0;
      Math.random = () => 0;
      siegen = 3;
      nachher = () => {
        Math.random = random;
        delete s.special;
        delete g.bidTargets;
      };
      return;
    }
    // rad-dann: Die Abstimmung läuft (ausgerufen), dann wird das Glücksrad fällig, und OMI hat ausgeredet
    sicher(tick);
    if (!g.zwVote) return;
    r.gebaut = true;
    g.T.bid = Math.min(g.T.bid, 30);
    const v = g.zwVote;
    const warte = () => {
      if (g.zwVote !== v) return;
      if (v.ende === Infinity) return void g.later(0.5, warte);
      if (!r.faellig) g.memes.radT = 0;
      r.faellig = true;
      omiFertig(g);
      g.later(0.5, warte);
    };
    warte();
  };
  // (die Störung kommt gleich: bis zum Ergebnis der Abstimmung vergeht danach höchstens eine Minute)
  for (let s = 0; s < 120; s++) {
    if (!S.step(1)) break;
    if (r.gebaut && r.votes && !g.zwVote && !g.memes.rad) break;
  }
  return r;
}
for (const fall of ['rad-dann', 'rad', 'gebot', 'siegen']) inLagen(7, fall, 2, (nr) => stoerung(fall, nr), (r) => `${r.votes} ausgerufen, `);

// --- 8. Eine Szene beginnt, während der Ruf wartet -------------------------------------------------------------------
// (Code-Audit 11 R24-D1: Mini Adams Ruf wartet in der Sprachausgabe oft hinter einem Satz – zwischenRuf reiht ihn nach
// SYNC_CODE.warten Sekunden ein, und er wartet bis zu SYNC_CODE.stale. Begann in dieser Zeit eine Szene – Taste K am
// Kaugummiautomaten, ein Ladestopp –, kehrte onStart nur zurück: Mini Adam rief in der Szene aus, niemand stimmte ab,
// und die Abstimmung blieb mit ende Infinity stehen – bis zum Ende des Streams ruhten die Gebote, nur das Bieterfenster
// bot noch, kein Glücksrad, kein Zwischenstopp mehr.)
// Nachgebaut wie speech.js pump: Der Ruf beginnt 4 s nach dem Einreihen – erst fragt die Sprachausgabe den Wortlaut
// (null: Der Satz entfällt, onDrop), dann onStart. 1 s nach dem Einreihen beginnt die Szene (30 s lang, der Wagen steht).
// Geprüft: Der Ruf beginnt nicht in der Szene, und die Abstimmung hängt danach nicht. Seit der Entscheidung des
// Eigentümers vom 19.12.2026 (G5, R25-G5-Antwort-1: „Die Abstimmung wird nicht verworfen“) auch: Mini Adam ruft sie
// nach der Szene aus, und sie endet mit einem Ergebnis. (Die Lage lässt der Runde genug Zeit für jeden Umweg, auch nach
// 30 s Szene. Bis zum 22.12.2026 verlangte der Prüfstand es auch, wenn danach nur noch ein Brunnen passte und die
// Abstimmung nach der Regel still entfällt – Rüttel 2, Keim 700: 230 s blieben, Dettelbach kostete 232.)
console.log('8. Eine Szene beginnt, während der Ruf wartet:');
/**
 * Der erste Ruf wartet in der Sprachausgabe: 1 s später beginnt die Szene z und dauert 30 s, 4 s nach dem Einreihen wäre er
 * dran. beginnt/endet: was dabei noch geschieht, ruf(V): beim Einreihen, spaeter(text): jeder weitere Ruf. Liefert
 * { V, t }, sobald er eingereiht ist.
 */
function rufWartet(S, z, { ruf = null, beginnt = null, endet = null, spaeter = null, mitten = null } = {}) {
  const g = S.game;
  const w = { V: null, t: 0 };
  const say = g.speech.say;
  g.speech.say = (text, voice, o) => {
    if (!text.startsWith('Zwischenstopp!')) return say(text, voice, o);
    if (w.V) {
      if (spaeter) spaeter(text);
      return say(text, voice, o);
    }
    w.V = g.zwVote;
    w.t = g.t;
    if (ruf) ruf(w.V);
    g.later(1, () => {
      z.an = true;
      if (beginnt) beginnt(w.V);
    });
    g.later(31, () => {
      z.an = false;
      if (endet) endet(w.V);
    });
    g.later(4, () => {
      if (o.wortlaut && !o.wortlaut()) return void (o.onDrop && o.onDrop());
      if (z.an && mitten) mitten();
      o.onStart(Math.max(1.2, text.length / 14));
    });
    return Math.max(1.2, text.length / 14);
  };
  for (let s = 0; s < 90 && !w.V; s++) if (!S.step(1)) return null;
  return w.V ? w : null;
}
function szeneImRuf(name, nr) {
  const S = zwischenlage(nr);
  if (!S) return null;
  const g = S.game;
  const nv = g.navi;
  const r = { gebaut: false, fehler: [] };
  const z = szene(S, name);
  let V = null;
  const wahl = g.zwischenWahl.bind(g);
  g.zwischenWahl = () => {
    const v = g.zwVote;
    wahl();
    if (v && v === V) r.ergebnis = g.zwischen && V.opt.some((o) => o.t === g.zwischen.t) ? g.zwischen.t.name : '–';
  };
  const w = rufWartet(S, z, { mitten: () => r.fehler.push(`Mini Adam ruft mitten in der Szene (${name}) aus`) });
  if (!w) return null;
  V = w.V;
  r.gebaut = true;
  r.t = w.t;
  S.step(40);
  if (g.zwVote === V && V.ende === Infinity) r.fehler.push(`die Abstimmung hängt (nie ausgerufen, ende Infinity, seit ${fmt(g.t - V.t0)} s)`);
  // (nach der Szene: ausgerufen, und mit Ergebnis – sie entfällt nicht, R25-G5-Antwort-1)
  S.step(45);
  const nach = S.log.say.filter((x) => x.t > r.t + 30.5 && x.text.startsWith('Zwischenstopp!') && x.voice === 'adam');
  if (nach.length !== 1) r.fehler.push(`nach der Szene ${nach.length}-mal ausgerufen statt einmal`);
  if (!r.ergebnis || r.ergebnis === '–') r.fehler.push(`nach der Szene kein Ergebnis (${r.ergebnis || 'nie gewertet'})`);
  // (… und auch später nicht: Eine hängende Abstimmung hielt die Gebote bis zum Ende des Streams an)
  S.step(300);
  if (g.zwVote === V && V.ende === Infinity) r.fehler.push(`die Abstimmung hängt noch 5 Minuten später (T.bid ${fmt(g.T.bid, 1)}, ${nv.changes} Gebote)`);
  return r;
}
for (const name of ['automat', 'charging']) inLagen(8, name, 2, (nr) => szeneImRuf(name, nr), (r) => `Ruf bei ${fmt(r.t)} s, Ergebnis ${r.ergebnis}, `);

// --- 9. Eine Szene oder ein Ladestopp während der ausgerufenen Abstimmung ----------------------------------------------
// (Entscheidung des Eigentümers 19.12.2026, G5, R25-G5-Antwort-1: „Beginnt der Spieler während der Abstimmung eine
// Szene – Folge unterwegs, Laden, Kaugummiautomat –, wird die Abstimmung nicht verworfen. Sie wird nach der Szene mit
// den normalen Prüfungen von zwischenWahl gewertet. Fällt der Zwischenstopp dann weg, erscheint nur ein Hinweis am
// Rand, etwa ‚Zwischenstopp fällt aus: Ladestopp geht vor‘. Gesprochen wird nichts.“ Bis dahin verwarf zwischenWahl die
// Abstimmung in einer Szene still, nachdem der Chat abgestimmt hatte, und ein mit L eingeplanter Ladestopp blieb neben
// dem gewählten Umweg stehen.)
// Gebaut: Die Abstimmung beginnt, sobald sie darf, Mini Adam ruft sie aus; 3 s danach beginnt die Szene (automat bzw.
// charging) und endet 10 s nach dem Ende der Abstimmung – oder der Spieler plant mit L einen Ladestopp (akku.planStop).
// Geprüft: In der Szene wird nicht gewertet und nichts verworfen, danach gibt es ein Ergebnis; mit Ladestopp keins, der
// Rand sagt „Zwischenstopp fällt aus: Ladestopp geht vor“, und niemand spricht vom Zwischenstopp.
console.log('9. Eine Szene oder ein Ladestopp während der Abstimmung:');
function waehrend(fall, nr) {
  const S = zwischenlage(nr);
  if (!S) return null;
  const g = S.game;
  const nv = g.navi;
  const r = { gebaut: false, fehler: [] };
  const z = fall === 'laden' ? null : szene(S, fall);
  const V = abstimmung(S);
  if (!V) return null;
  const tRuf = g.t;
  S.step(3);
  if (g.zwVote !== V) return null;
  if (z) z.an = true;
  else {
    g.akku.planStop();
    if (nv.trip.stop < 0 && nv.trip.post < 0) return null;
  }
  r.gebaut = true;
  r.t = tRuf;
  const bis = V.ende + 10;
  // (liegt der Park gleich an der nächsten Ausfahrt, steht der Wagen dort, bevor die Zeit um ist, und der Stopp ist
  // eingelöst – 22.12.2026, Rüttel 3, Keim 704: geplant 505 m vor Bischofsheim in der Rhön, 27 s später dort)
  const { stop, post } = nv.trip;
  let da = false;
  while (g.t < bis) {
    if (!S.step(0.5)) return null;
    const c = nv.trip.section;
    da ||= (stop >= 0 && c.park === stop) || (post >= 0 && c.place === post);
    if (z && g.zwVote !== V) {
      r.fehler.push(`in der Szene (${fall}) ${g.zwischen ? 'gewertet' : 'verworfen'}, ${fmt(g.t - V.ende, 1)} s nach dem Ende der Abstimmung`);
      break;
    }
  }
  if (z) z.an = false;
  S.step(2);
  if (g.zwVote === V) r.fehler.push('2 s nach der Szene noch nicht gewertet');
  const toast = S.log.toast.filter((x) => x.t >= tRuf && /^🛑 Zwischenstopp fällt aus/.test(x.text));
  if (fall === 'laden') {
    if (g.zwischen) r.fehler.push(`mit eingeplantem Ladestopp trotzdem Zwischenstopp in ${g.zwischen.t.name}`);
    const soll = '🛑 ' + fillTemplate(ZWISCHEN_TEXT.aus, { grund: ZWISCHEN_TEXT.grund.laden });
    if (!toast.some((x) => x.text === soll)) r.fehler.push(`kein Hinweis „${soll}“ am Rand (${toast.map((x) => x.text).join(' | ') || 'keiner'})`);
    if (nv.trip.stop < 0 && nv.trip.post < 0 && !da) r.fehler.push('der Ladestopp ist weg');
  } else {
    if (!g.zwischen || !V.opt.some((o) => o.t === g.zwischen.t)) r.fehler.push(`nach der Szene kein Ergebnis (Stimmen ${V.stimmen.join('/')})`);
    if (toast.length) r.fehler.push(`Hinweis „${toast[0].text}“, obwohl der Zwischenstopp gilt`);
  }
  // (gesprochen wird nichts über den Ausfall: nach dem Ruf spricht niemand vom Zwischenstopp, außer OMI nach der Wahl)
  const omi = g.zwischen ? fillTemplate(ZWISCHEN_TEXT.omi, { ort: g.zwischen.t.name, ziel: V.haupt.name }) : null;
  const sprach = S.log.say.filter((x) => x.t > tRuf + 0.1 && /Zwischenstopp/i.test(x.text) && x.text !== omi);
  if (sprach.length) r.fehler.push(`gesprochen: „${sprach[0].text}“`);
  return r;
}
for (const fall of ['automat', 'charging', 'laden']) inLagen(9, fall, 2, (nr) => waehrend(fall, nr), (r) => `Ruf bei ${fmt(r.t)} s, `);

// --- 10. Die Wette aufs Ziel der Runde bei einem Zwischenstopp ------------------------------------------------------
// (Entscheidung des Eigentümers 19.12.2026, G5, R25-G5-Antwort-2: „Eine Wette aufs Rundenziel, angenommen vor der
// Abstimmung, platzt nicht, wenn der Zwischenstopp gewählt wird; ihre Frist verlängert sich um den Umweg plus
// ZWISCHEN.halt.“ Bis dahin platzte sie mit „neues Navi-Ziel“, sobald der Brunnen des Zwischenstopps im Navi stand.)
// Seit der Entscheidung des Eigentümers 19.12.2026 (auf Code-Audit 11 R26, Frage 1 – R27-G-Antwort-h) wächst die Frist
// nur um den Umweg: Während des Halts am Brunnen und der Folge steht die Uhr der Wette ohnehin, der Halt zählte doppelt.
// Gebaut: Im Bild, in dem die Abstimmung beginnt, gilt eine Wette aufs Ziel der Runde (wie das Spiel sie anbietet,
// WETTEN.ziel.make, angenommen mit der Hupe; ok() verlangt den Zuschlag, die Abstimmung kommt meist davor – hier zählt,
// was mit der Wette geschieht). Geprüft: Mit der Wahl wächst die Frist genau um den Umweg (in der Uhr des Spiels:
// clockSecs je driveSecs), die Uhr der Wette steht, solange der Wagen am Brunnen hält und die Folge läuft, die Wette
// platzt nicht, und sie wird am Ziel der Runde entschieden (gewonnen oder auf Zeit verloren).
console.log('10. Wette aufs Ziel der Runde bei einem Zwischenstopp:');
function rundenwette(nr) {
  const S = zwischenlage(nr);
  if (!S) return null;
  const g = S.game;
  const nv = g.navi;
  const r = { gebaut: false, fehler: [] };
  let b = null;
  const V = abstimmung(S, () => {
    g.wetten.bet = null;
    const w = WETTEN.ziel.make(g, Math.random);
    g.wetten.offer = { kind: 'ziel', w, name: 'Prüfstand', text: fillTemplate(WETTEN_LINES.text.ziel, w), until: g.t + 30 };
    hupeFrei(g);
    if (g.wetten.horn()) b = g.wetten.bet;
  });
  if (!V || !b || g.wetten.bet !== b) return null;
  let soll = null;
  let vorher = null;
  const wahl = g.zwischenWahl.bind(g);
  g.zwischenWahl = () => {
    const v = g.zwVote;
    if (v === V) {
      const fahrt = nv.driveSecs();
      vorher = { end: b.end, uhr: nv.clockSecs() / fahrt };
    }
    wahl();
    if (v !== V || !g.zwischen) return;
    const o = V.opt.find((x) => x.t === g.zwischen.t);
    soll = Math.max(0, o.umweg) * vorher.uhr;
    r.mehr = b.end - vorher.end;
    r.ort = o.t.name;
  };
  let aus = null;
  const reached = g.stats.naviReached;
  const finish = g.wetten.finish.bind(g.wetten);
  g.wetten.finish = (how) => {
    if (g.wetten.bet === b && !aus) aus = { how, t: g.t, at: nv.reached && nv.reached.name, n: g.stats.naviReached - reached, spaet: g.wetten.now(b) > b.end, zw: g.zwischen && g.zwischen.t.name };
    return finish(how);
  };
  for (let s = 0; s < 120 && g.zwVote === V; s++) if (!S.step(0.5)) return null;
  if (!g.zwischen) return null;
  r.gebaut = true;
  r.t = g.t;
  if (!(Math.abs(r.mehr - soll) < 0.5)) r.fehler.push(`Frist um ${fmt(r.mehr)} s gewachsen statt um ${fmt(soll)} s (Umweg nach ${r.ort}, ohne Halt)`);
  // (am Brunnen des Zwischenstopps – Halt und Folge – steht die Uhr der Wette: Darum bekommt sie den Halt nicht dazu)
  r.halt = 0;
  for (let s = 0; s < 1500 && !aus; s++) {
    const steht = g.wetten.bet === b && (g.zwischenHier() || !!g.tv);
    const lief = g.wetten.now(b) - b.t0;
    if (!S.step(1)) break;
    if (steht && g.wetten.bet === b && (g.zwischenHier() || !!g.tv)) {
      r.halt++;
      const mehr = g.wetten.now(b) - b.t0 - lief;
      if (mehr > 0.05 && !r.lief) {
        r.lief = true;
        r.fehler.push(`die Uhr der Wette läuft am Brunnen des Zwischenstopps (${fmt(mehr, 2)} s in 1 s, ${g.tv ? 'Folge' : 'Halt'})`);
      }
    }
  }
  r.aus = aus;
  if (!aus) r.fehler.push('die Wette wurde nie entschieden');
  else if (aus.how === 'void') r.fehler.push(`die Wette ist geplatzt (${fmt(aus.t - r.t)} s nach der Wahl, Zwischenstopp ${aus.zw || '–'})`);
  else if (aus.how === 'won' && (aus.n !== 1 || aus.at !== V.haupt.name)) r.fehler.push(`gewonnen, aber nicht am Ziel der Runde ${V.haupt.name} (${aus.at})`);
  else if (aus.how === 'lost' && !aus.spaet && !nv.missed) r.fehler.push(`verloren, obwohl die Frist nicht um war und das Ziel nicht verpasst (${aus.zw || '–'})`);
  if (!r.halt) r.fehler.push('kein Halt am Brunnen des Zwischenstopps gesehen');
  return r;
}
inLagen(10, '', 3, rundenwette, (r) => `Zwischenstopp ${r.ort}, Frist +${fmt(r.mehr)} s, ${r.halt} s am Brunnen → ${r.aus ? r.aus.how : '–'}, `);

// --- 11. Nach einem Bieterduell in derselben Runde ---------------------------------------------------------------------
// (Entscheidung des Eigentümers 19.12.2026, G5, R25-G5-Antwort-3: „this.duel blockiert eine Abstimmung nur, solange ein
// Duell läuft. Ist es entschieden, darf in derselben Runde wieder abgestimmt werden.“ this.duel bleibt nach dem Duell
// bis zum Zuschlag gesetzt; bis dahin gab es in der offenen Auktion danach keine Abstimmung mehr.)
// Gebaut: Sobald die Abstimmung beginnen dürfte, setzt der Prüfstand ein Bieterduell an (zwei Gebote: der
// Herausforderer auf das zweite Ziel der Lage, zu dem auch abgestimmt werden dürfte, dann wer vorn lag – das Ziel ist
// danach wieder dasselbe), wie economy.js nextBid es plant. Geprüft: Solange das Duell läuft, beginnt keine Abstimmung
// (gewürfelt mit Math.random 0); danach, mit g.duel noch gesetzt, beginnt sie, sobald sonst alles passt.
console.log('11. Nach einem Bieterduell in derselben Runde:');
function nachDuell(nr) {
  const S = zwischenlage(nr, { zwei: true });
  if (!S) return null;
  const g = S.game;
  const r = { gebaut: false, lief: 0, fehler: [] };
  const tick = g.zwischenTick.bind(g);
  let phase = 0;
  let ende = 0;
  g.zwischenTick = () => {
    if (phase === 0) {
      if (!bereit(g)) return tick();
      // (ein Duell mit zwei Geboten, sein erstes fällt jetzt: changeNavi legt g.duel an)
      g.eco.bids.duel = 1;
      g.bidPlan = { kind: 'duel', first: true, increment: 10, delay: 0 };
      g.T.bid = 0;
      g.pickBidTarget = () => S.lage.zweites;
      phase = 1;
      return;
    }
    if (phase === 1) {
      delete g.pickBidTarget;
      const laeuft = !!g.duel && g.bidPlan.kind === 'duel' && !g.bidPlan.first;
      if (laeuft) {
        r.lief++;
        sicher(tick);
        if (g.zwVote) {
          r.fehler.push(`Abstimmung, während das Duell läuft (${g.duel.n} Gebote)`);
          phase = 3;
        }
        return;
      }
      if (!g.duel || !r.lief) return tick();
      phase = 2;
      ende = g.t;
      // (danach ist Ruhe: Was die Kasse als Nächstes plant – noch ein Duell, ein großes Gebot –, ist hier nicht dran)
      g.eco.cutRace();
      g.bidPlan = { kind: 'step', increment: 10, delay: 300 };
      g.T.bid = 300;
    }
    if (phase === 2) {
      // (entschieden, g.duel steht noch: Sobald sonst alles passt, beginnt die Abstimmung)
      if (g.t - ende > 60) phase = 3;
      if (!bereit(g, true)) return;
      r.gebaut = true;
      phase = 3;
      sicher(tick);
      if (!g.zwVote) r.fehler.push(`nach dem entschiedenen Duell (${g.duel ? g.duel.n : 0} Gebote) beginnt keine Abstimmung`);
      return;
    }
    return tick();
  };
  for (let s = 0; s < 150 && phase < 3; s++) if (!S.step(1)) break;
  if (r.fehler.length) r.gebaut = true;
  return r;
}
inLagen(11, '', 3, nachDuell, (r) => `${r.lief} Bilder mit laufendem Duell, `);

// --- 12. Der Cent mehr während der Abstimmung ------------------------------------------------------------------------
// (Entscheidung des Eigentümers 19.12.2026, G5, auf Code-Audit 11 R24, Frage 1 – R26-G5-Antwort-4: Der Cent mehr
// entfällt während einer Zwischenstopp-Abstimmung wie in einer Folge BrunnenTV, „Solange abgestimmt wird, ruhen die
// Gebote“. Er kommt 9 bis 13 s nach einem ruhigen Gebot – memes.js bid, CENT_RULE –, und prüfte die Abstimmung nicht:
// Derselbe Bieter bot mitten in ihr einen Cent mehr, mit James' Gebotszeile, Kasse und einer zweiten Navi-Durchsage.)
// Gebaut: Im Bild, in dem die Abstimmung beginnt, plant memes.js den Cent mehr wie nach einem ruhigen Gebot (centStream
// erzwungen, nach CENT_RULE.after Sekunden Stream); er fällt in die Abstimmung (memes). Dazu fällig 1 s nach ihrem
// Beginn, vor Mini Adams Ruf (sofort), und 1 s nach dem Ruf (ausgerufen). Geprüft: kein Gebot (keine Kasse
// „Navi-Gebote“, kein Cent im Navi, keine Gebotszeile von James, kein Staunen des Chats), die Abstimmung endet mit
// Ergebnis.
console.log('12. Der Cent mehr während der Abstimmung:');
function centImVote(nr, wann) {
  const S = zwischenlage(nr, { ab: CENT_RULE.after + 10 });
  if (!S) return null;
  const g = S.game;
  const nv = g.navi;
  const r = { gebaut: false, fehler: [] };
  // (alle, die während der Abstimmung fällig werden: Einen kann der Stream schon selbst geplant haben, und der kam auch
  // einmal vor dem Ruf, als die Lage einen danach verlangte. Rüttel-Probe, 23.12.2026)
  const faellig = [];
  const cm = g.centMehr.bind(g);
  g.centMehr = (b, t) => {
    const v = g.zwVote;
    const ja = cm(b, t);
    if (v) faellig.push({ t: g.t, ausgerufen: v.ende !== Infinity });
    if (v && ja) r.fehler.push(`Cent mehr von ${b} → ${t.name} während der Abstimmung (${v.ende !== Infinity ? 'ausgerufen' : 'vor dem Ruf'})`);
    return ja;
  };
  const earn = g.earn.bind(g);
  g.earn = (amount, label, o) => {
    if (g.zwVote && label === 'Navi-Gebote') r.fehler.push(`Kasse „Navi-Gebote“ ${fmt(amount, 2)} € während der Abstimmung`);
    return earn(amount, label, o);
  };
  const staunen = g.memes.centMehr.bind(g.memes);
  g.memes.centMehr = (t) => {
    if (g.zwVote) r.fehler.push('der Chat staunt über den Cent mehr während der Abstimmung');
    return staunen(t);
  };
  const plane = (gg) => {
    r.changes = nv.changes;
    // (ein Cent mehr vor der Abstimmung steht zu Recht im Navi: Keim 702 kam mit gewürfeltem Rundenauftakt, economy.js
    // AUFTAKT, mit 80,01 € in die Abstimmung – geprüft wird, ob er während ihr dazukam)
    r.gebot0 = nv.gebotText;
    gg.memes.centStream = true;
    gg.memes.centDone = false;
    // (wie changeNavi nach einem ruhigen Gebot: memes.bid prüft Spielzeit, Ruhe und Fahrzeit selbst)
    gg.memes.bid(nv.bidder, nv.target, 60);
    r.geplant = gg.memes.centDone;
  };
  // (sofort: fällig 1 s nach Beginn der Abstimmung, vor Mini Adams Ruf – so lange spricht noch jemand, auf den er wartet;
  // ausgerufen: 1 s nach dem Ruf – memes.bid wartet sonst 9 bis 13 s, und der Ruf kommt meist vorher)
  const gleich = () => g.later(1, () => g.centMehr(nv.bidder, nv.target));
  const V = abstimmung(S, () => {
    if (wann === 'ausgerufen') return;
    plane(g);
    if (wann !== 'sofort' || !r.geplant) return;
    g.voiceUntil = Math.max(g.voiceUntil, g.t + 2);
    gleich();
  });
  if (!V) return null;
  if (wann === 'ausgerufen') {
    plane(g);
    if (r.geplant) gleich();
  }
  if (!r.geplant) return null;
  for (let s = 0; s < 200 && g.zwVote === V; s++) if (!S.step(0.5)) return null;
  r.faellig = faellig.find((x) => wann === 'memes' || x.ausgerufen === (wann === 'ausgerufen'));
  if (!r.faellig) return null;
  r.gebaut = true;
  if (nv.changes !== r.changes) r.fehler.push(`das Navi zählt ${nv.changes - r.changes} Gebote während der Abstimmung`);
  if (nv.cent && nv.gebotText !== r.gebot0) r.fehler.push(`das Navi zeigt den Cent mehr (${nv.gebotText}, vor der Abstimmung ${r.gebot0})`);
  const james = S.log.chat.find((c) => c.t >= V.t0 && /bietet [\d.]+,01\s€/.test(c.text));
  if (james) r.fehler.push(`James meldet den Cent mehr: „${james.text}“`);
  if (!g.zwischen || !V.opt.some((o) => o.t === g.zwischen.t)) r.fehler.push(`kein Ergebnis (Stimmen ${V.stimmen.join('/')})`);
  return r;
}
for (const wann of ['memes', 'sofort', 'ausgerufen']) inLagen(12, wann, 2, (nr) => centImVote(nr, wann), (r) => `fällig bei ${fmt(r.faellig.t)} s (${r.faellig.ausgerufen ? 'ausgerufen' : 'vor dem Ruf'}), `);

// --- 13. Ein Angebot aufs Ziel der Runde, das bei der Wahl noch steht --------------------------------------------------
// (Entscheidung des Eigentümers 19.12.2026, auf Code-Audit 11 R25, Frage 2 – R27-G-Antwort-b: „Ein noch nicht
// angenommenes Angebot einer Wette aufs Ziel der Runde verfällt mit der Wahl des Zwischenstopps. Danach darf das
// Wettsystem wie üblich ein neues anbieten, mit der dann richtigen Dauer. Die Verlängerung gilt nur angenommenen
// Wetten.“ Bis dahin wuchs auch die Frist des Angebots, sein Text nannte weiter die alte Dauer.)
// Gebaut: Unmittelbar vor der Wahl steht ein Angebot aufs Ziel der Runde (wie das Spiel es anbietet, WETTEN.ziel.make,
// seit eben). Geprüft: Mit der Wahl ist es weg (auch vom Rand), die Hupe nimmt es danach nicht mehr an, und ein neues
// Angebot aufs Navi-Ziel nennt das Ziel und die Dauer von dann (WETTEN.ziel.make im Bild des Angebots).
// Dazu (Entscheidung des Eigentümers 19.12.2026, R29-G-Antwort-m): Der Chat bleibt beim Verfallen still – keine Zeile
// aus WETTEN_LINES.feige, er hat den Zwischenstopp selbst gewählt (der Würfel der Wetten steht bei der Wahl auf „sagt
// etwas“, sonst schwiege er nur jedes zweite Mal).
console.log('13. Ein Angebot aufs Ziel der Runde bei der Wahl:');
function angebotBeiWahl(nr) {
  const S = zwischenlage(nr);
  if (!S) return null;
  const g = S.game;
  const r = { gebaut: false, fehler: [] };
  const V = abstimmung(S);
  if (!V) return null;
  let o = null;
  let weg = 0;
  const dropKey = g.ui.dropKey;
  g.ui.dropKey = (key) => {
    if (key === 'wette' && o) weg++;
    return dropKey && dropKey(key);
  };
  const wahl = g.zwischenWahl.bind(g);
  g.zwischenWahl = () => {
    if (g.zwVote === V) {
      // (läuft gerade eine andere Wette, ist sie hier nicht dran)
      g.wetten.bet = null;
      const w = WETTEN.ziel.make(g, Math.random);
      o = { kind: 'ziel', w, name: 'Prüfstand', text: fillTemplate(WETTEN_LINES.text.ziel, w), until: g.t + WETTE.offer };
      g.wetten.offer = o;
      r.secs = w.secs;
    }
    const rnd = g.wetten.rnd;
    const chat0 = S.log.chat.length;
    g.wetten.rnd = () => 0;
    try {
      wahl();
    } finally {
      g.wetten.rnd = rnd;
    }
    const feige = S.log.chat.slice(chat0).filter((c) => WETTEN_LINES.feige.includes(c.text));
    if (o && feige.length) r.fehler.push(`mit der Wahl verfällt das Angebot, und der Chat ruft „${feige[0].text}“ (${feige[0].name})`);
  };
  for (let s = 0; s < 120 && g.zwVote === V; s++) if (!S.step(0.5)) return null;
  if (!o || !g.zwischen) return null;
  r.gebaut = true;
  r.ort = g.zwischen.t.name;
  if (g.wetten.offer === o) r.fehler.push(`das Angebot steht nach der Wahl noch (Frist ${fmt(o.w.secs)} s, vorher ${fmt(r.secs)} s): „${o.text}“`);
  if (!weg) r.fehler.push('das Angebot steht nach der Wahl noch am Rand');
  if (g.wetten.horn() && g.wetten.bet && g.wetten.bet.text === o.text) r.fehler.push('die Hupe nimmt das alte Angebot nach der Wahl noch an');
  // (danach bietet der Chat wie üblich neu an: mit Ziel und Dauer von dann)
  const make = WETTEN.ziel.make;
  let neu = null;
  WETTEN.ziel.make = (gg, rnd) => {
    const w = make(gg, rnd);
    if (!neu) neu = { w, ziel: gg.navi.target && gg.navi.target.name, clock: gg.navi.clockSecs() };
    return w;
  };
  try {
    for (let s = 0; s < 900 && !neu && !g.wetten.bet; s++) if (!S.step(1)) break;
  } finally {
    WETTEN.ziel.make = make;
  }
  if (neu) {
    r.neu = neu;
    if (neu.w.ort !== neu.ziel) r.fehler.push(`neues Angebot nennt ${neu.w.ort}, im Navi steht ${neu.ziel}`);
    if (!(neu.w.secs >= neu.clock && neu.w.secs <= neu.clock * 1.16 + 30)) r.fehler.push(`neues Angebot mit ${fmt(neu.w.secs)} s Frist bei ${fmt(neu.clock)} s Fahrt in der Uhr des Spiels`);
    if (g.wetten.offer && g.wetten.offer.w === neu.w && g.wetten.offer.text !== fillTemplate(WETTEN_LINES.text.ziel, neu.w)) r.fehler.push('Text und Frist des neuen Angebots passen nicht');
  }
  return r;
}
inLagen(13, '', 3, angebotBeiWahl, (r) => `Zwischenstopp ${r.ort}, Angebot ${fmt(r.secs)} s${r.neu ? `, neues Angebot nach ${r.neu.w.ort} (${fmt(r.neu.w.secs)} s)` : ''}, `);

// --- 14. Nach einer langen Szene passt der Umweg nicht mehr in die Runde --------------------------------------------
// (Entscheidung des Eigentümers 19.12.2026, auf Code-Audit 11 R26, Frage 2 – R27-G-Antwort-i: „Hat die Abstimmung eine
// lange Szene abgewartet (etwa Laden), prüft zwischenWahl danach, ob der Umweg noch in ZWISCHEN.takt passt; sonst fällt
// der Zwischenstopp aus, mit dem Hinweis ‚🛑 Zwischenstopp fällt aus: …‘.“ Bis dahin prüfte das nur zwischenTick zu
// Beginn: Nach einem Ladestopp von ein paar Minuten kam der Umweg trotzdem, und die Runde dauerte über 20 Minuten.)
// Gebaut: Mini Adam ruft die Abstimmung aus, 3 s danach beginnt ein Ladestopp (charging wie in Abschnitt 9) bis 10 s nach
// ihrem Ende; er dauert 8 Minuten (im Prüfstand rückt eco.sinceArrival um 480 s vor). Geprüft: Danach gilt kein
// Zwischenstopp, das Ziel der Runde bleibt im Navi, der Rand sagt „Zwischenstopp fällt aus: keine Zeit mehr“, und
// niemand spricht davon. (Eine kurze Szene, nach der die Zeit reicht, endet mit Ergebnis: Abschnitt 9.)
console.log('14. Nach einer langen Szene passt der Umweg nicht mehr:');
/** Der kleinste Umweg der Brunnen, die zur Wahl stehen. */
const kleinsterUmweg = (V) => Math.min(...V.opt.map((o) => Math.max(0, o.umweg)));
function langeSzene(nr) {
  const S = zwischenlage(nr);
  if (!S) return null;
  const g = S.game;
  const nv = g.navi;
  const r = { gebaut: false, fehler: [] };
  const z = szene(S, 'charging');
  const V = abstimmung(S);
  if (!V) return null;
  const tRuf = g.t;
  S.step(3);
  if (g.zwVote !== V) return null;
  z.an = true;
  g.eco.sinceArrival += 480;
  while (g.t < V.ende + 10) if (!S.step(0.5)) return null;
  const rest = g.zwischenRest();
  if (!(rest < kleinsterUmweg(V))) return null;
  z.an = false;
  S.step(2);
  r.gebaut = true;
  r.t = tRuf;
  r.rest = rest;
  if (g.zwVote === V) r.fehler.push('2 s nach der Szene noch nicht gewertet');
  if (g.zwischen) r.fehler.push(`Zwischenstopp in ${g.zwischen.t.name}, obwohl die Runde nur noch ${fmt(rest)} s für Umweg und Halt hat`);
  if (nv.target !== V.haupt) r.fehler.push(`im Navi steht ${nv.target ? nv.target.name : '–'} statt des Ziels der Runde ${V.haupt.name}`);
  const soll = '🛑 ' + fillTemplate(ZWISCHEN_TEXT.aus, { grund: ZWISCHEN_TEXT.grund.zeit });
  const toast = S.log.toast.filter((x) => x.t >= tRuf && /^🛑 Zwischenstopp fällt aus/.test(x.text));
  if (!toast.some((x) => x.text === soll)) r.fehler.push(`kein Hinweis „${soll}“ am Rand (${toast.map((x) => x.text).join(' | ') || 'keiner'})`);
  const sprach = S.log.say.filter((x) => x.t > tRuf + 0.1 && /Zwischenstopp/i.test(x.text));
  if (sprach.length) r.fehler.push(`gesprochen: „${sprach[0].text}“`);
  return r;
}
inLagen(14, '', 2, langeSzene, (r) => `Ruf bei ${fmt(r.t)} s, danach ${fmt(r.rest)} s für Umweg und Halt, `);

// --- 15. Der Ruf wartet auf eine lange Szene, danach reicht die Zeit für keinen Umweg mehr -------------------------
// (Code-Audit 11 R28-D1, 19.12.2026: Abschnitt 14 prüft die Wahl nach einer Szene (R27-G-Antwort-i). Wartete aber schon
// der Ruf auf die Szene – sie beginnt, während er in der Sprachausgabe hinter einem Satz steht, wie in Abschnitt 8 –,
// rief Mini Adam die Abstimmung nach ihr aus, obwohl keiner der Umwege mehr in ZWISCHEN.takt passte: Der Chat stimmte
// ab, und eine halbe Minute später fiel sie mit „keine Zeit mehr“ aus – das stand schon beim Ruf fest.)
// Gebaut wie Abschnitt 8 (der Ruf beginnt 4 s nach dem Einreihen, 1 s danach beginnt ein Ladestopp, 30 s lang), dazu
// dauert er 8 Minuten (eco.sinceArrival + 480 s wie in Abschnitt 14). Geprüft: Nach der Szene ruft Mini Adam nicht aus,
// kein „🗳️ Zwischenstopp?“, keine Stimmen, kein Zwischenstopp, das Ziel der Runde bleibt, und die Abstimmung entfällt
// still wie jede, die nicht ausgerufen war (kein „fällt aus“ am Rand). Reicht die Zeit nach der Szene, ruft er weiter aus
// und sie endet mit Ergebnis: Abschnitt 8. (Das Glücksrad ruht in der Lage: Entfällt die Abstimmung, dürfte es in der
// ruhigen Pause drehen, die es bis dahin abwartete – R30-G-Antwort-p –, und sein Ziel wäre ein neues.)
console.log('15. Der Ruf wartet auf eine lange Szene, danach reicht die Zeit nicht mehr:');
function rufLangeSzene(nr) {
  const S = zwischenlage(nr);
  if (!S) return null;
  const g = S.game;
  const nv = g.navi;
  const r = { gebaut: false, fehler: [] };
  const z = szene(S, 'charging');
  const w = rufWartet(S, z, { beginnt: () => (g.eco.sinceArrival += 480) });
  if (!w) return null;
  const { V } = w;
  r.t = w.t;
  S.step(30.5);
  r.rest = g.zwischenRest();
  if (!(r.rest < kleinsterUmweg(V))) return null;
  r.gebaut = true;
  S.step(60);
  const nach = r.t + 30.5;
  const rufe = S.log.say.filter((x) => x.t > nach && x.voice === 'adam' && x.text.startsWith('Zwischenstopp!'));
  if (rufe.length) r.fehler.push(`Mini Adam ruft nach der Szene aus, obwohl die Runde nur noch ${fmt(r.rest)} s für Umweg und Halt hat`);
  if (S.log.toast.some((x) => x.t > nach && x.text.startsWith('🗳️ Zwischenstopp?'))) r.fehler.push('„🗳️ Zwischenstopp?“ am Rand nach der Szene');
  const stimmen = S.log.chat.filter((c) => c.t > nach && STIMME.test(c.text)).length;
  if (stimmen) r.fehler.push(`${stimmen} Stimmen im Chat nach der Szene`);
  if (g.zwVote === V) r.fehler.push('die Abstimmung steht noch');
  if (g.zwischen) r.fehler.push(`Zwischenstopp in ${g.zwischen.t.name}`);
  if (nv.target !== V.haupt) r.fehler.push(`im Navi steht ${nv.target ? nv.target.name : '–'} statt des Ziels der Runde ${V.haupt.name}`);
  const aus = S.log.toast.filter((x) => x.t > nach && /^🛑 Zwischenstopp fällt aus/.test(x.text));
  if (aus.length) r.fehler.push(`„${aus[0].text}“ am Rand für eine Abstimmung, die nie ausgerufen war`);
  return r;
}
inLagen(15, '', 2, rufLangeSzene, (r) => `Ruf bei ${fmt(r.t)} s, nach der Szene ${fmt(r.rest)} s für Umweg und Halt, `);

// --- 16. Der Zuschlag fällt bei der Wahl: OMI sagt beides ---------------------------------------------------------------
// (Entscheidung des Eigentümers 20.12.2026, Code-Audit 11 R32-Antwort-t, auf R30-durchsicht Frage 2: zwischenWahl ruft
// zuschlag und gleich danach zwischenZiel. Stand das Ziel der Runde noch nicht angesagt, bestellt der Zuschlag die
// Navi-Durchsage – seit R29-Antwort-13 entfiel sie aber, weil jetzt der Zwischenstopp im Navi stand. OMI sagt beides.)
// Gebaut mit echter Sprachausgabe auf der Spielzeit: Die Abstimmung beginnt, sobald sie darf, Mini Adam ruft sie aus; bei
// der Wahl ist das Ziel der Runde noch nicht angesagt (auction.said null). Geprüft: OMI spricht die Navi-Durchsage zum
// Ziel der Runde und danach die Zwischenstopp-Ansage.
console.log('16. Der Zuschlag fällt bei der Wahl:');
function zuschlagBeiWahl(nr) {
  const S = zwischenlage(nr);
  if (!S) return null;
  const g = S.game;
  const nv = g.navi;
  const r = { gebaut: false, fehler: [] };
  const V = abstimmung(S);
  if (!V) return null;
  const saved = { perf: performance.now, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
  let timers = [];
  let tid = 0;
  const nowMs = () => g.t * 1000;
  performance.now = nowMs;
  globalThis.setTimeout = (fn, ms = 0) => (timers.push({ id: ++tid, at: nowMs() + Math.max(0, ms), fn }), tid);
  globalThis.clearTimeout = (id) => (timers = timers.filter((x) => x.id !== id));
  const drain = () => {
    for (let k = 0; k < 100; k++) {
      timers.sort((a, b) => a.at - b.at || a.id - b.id);
      if (!timers.length || timers[0].at > nowMs()) return;
      timers.shift().fn();
    }
  };
  try {
    for (const m of ['nomi', 'naviDurchsage', 'studio', 'studioDurchsage', 'megafon', 'durchsage', 'adam']) {
      const f = g.ui[m];
      g.ui[m] = (...a) => (f(...a), { t: 1 });
    }
    const sp = new Speech();
    g.speech = sp;
    const gesagt = [];
    const weg = [];
    const say = sp.say.bind(sp);
    sp.say = (text, voice, o = {}) => say(text, voice, { ...o, onStart: (d, x = text) => (gesagt.push({ t: g.t, text: x }), o.onStart?.(d, x)), onDrop: () => (weg.push(text), o.onDrop?.()) });
    const wahl = g.zwischenWahl.bind(g);
    let haupt = null;
    g.zwischenWahl = () => {
      if (g.zwVote === V && nv.target === V.haupt) {
        // (die Auktion läuft noch, das Ziel der Runde ist noch nicht angesagt)
        g.auction.phase = 'offen';
        g.auction.said = null;
        haupt = V.haupt;
      }
      wahl();
    };
    for (let i = 0; i < 120 * 30 && g.zwVote === V; i++) {
      if (!S.step(1 / 30)) break;
      drain();
    }
    if (!haupt || !g.zwischen) return null;
    r.gebaut = true;
    r.ort = g.zwischen.t.name;
    r.haupt = haupt.name;
    const t0 = g.t;
    for (let i = 0; i < 60 * 30; i++) {
      if (!S.step(1 / 30)) break;
      drain();
    }
    const ziel = gesagt.find((x) => x.t >= t0 - 1 && x.text.startsWith('Das Naviziel') && x.text.includes(haupt.name));
    const zw = fillTemplate(ZWISCHEN_TEXT.omi, { ort: r.ort, ziel: haupt.name });
    const stopp = gesagt.find((x) => x.t >= t0 - 1 && x.text === zw);
    if (!ziel) r.fehler.push(`OMI sagt das Ziel der Runde ${haupt.name} nicht an (entfallen: ${weg.filter((x) => x.startsWith('Das Naviziel')).join(' | ') || '–'})`);
    if (!stopp) r.fehler.push(`OMI sagt den Zwischenstopp nicht an: „${zw}“`);
    if (ziel && stopp && !(ziel.t < stopp.t)) r.fehler.push('der Zwischenstopp kommt vor dem Ziel der Runde');
    sp.stopAll();
  } finally {
    performance.now = saved.perf;
    globalThis.setTimeout = saved.setTimeout;
    globalThis.clearTimeout = saved.clearTimeout;
  }
  return r;
}
inLagen(16, '', 2, zuschlagBeiWahl, (r) => `Zwischenstopp ${r.ort}, Ziel der Runde ${r.haupt}, OMI sagt beides: `);

// --- 17. Nach einer Szene passt einer der Umwege nicht mehr, die anderen schon ---------------------------------------
// (Code-Audit 11 R40-D2, 20.12.2026: Abschnitt 15 prüft den Ruf nach einer Szene, wenn keiner der Umwege mehr in die Zeit
// der Runde passt (R28-D1). Passte nur einer nicht mehr, stand er trotzdem zur Wahl – Keim 700: Der Runde blieben 154 s,
// Darmstadt mit 164 s Umweg neben Langen und Pfungstadt (136 s). Gewann er, fiel der Zwischenstopp nach der Abstimmung
// mit „keine Zeit mehr“ aus; das stand schon beim Ruf fest. Seit R39-Z1 nimmt zwischenRuf einzelne Brunnen heraus,
// deren Umweg nicht mehr passt – bis dahin nur einen, dessen Umweg gewachsen war.)
// Gebaut wie Abschnitt 15 (der Ruf wartet in der Sprachausgabe, 1 s danach beginnt ein Ladestopp, 30 s). Nach der Szene
// ist es so spät, dass der größte Umweg nicht mehr passt, der nächstkleinere schon (Mitte zwischen beiden, von dreien
// bleiben also zwei). Der Chat wählt den größten Umweg, der ausgerufen wird. Geprüft: Ausgerufen wird, was noch in die Zeit
// der Runde passt, und nur das, und die Abstimmung endet mit einem Zwischenstopp.
// Und knapp: Nach der Szene passt auch der größte Umweg noch, mit 2 s Luft, und bis zur Wahl fährt der Wagen 6 s
// langsamer, als das Navi rechnet (22.12.2026, Rüttel 1, Keim 702: Was beim Ruf passte, fiel nach der Abstimmung mit
// „keine Zeit mehr“ aus, weil die Szene vor dem Ruf bei der Wahl noch einmal zählte). Geprüft: Es gibt den Zwischenstopp.
console.log('17. Nach einer Szene passt einer der Umwege nicht mehr, oder alle noch knapp:');
function rufNachSzene(fall, nr) {
  const S = zwischenlage(nr);
  if (!S) return null;
  const g = S.game;
  const r = { gebaut: false, fehler: [] };
  const z = szene(S, 'charging');
  let V = null;
  let nachSzene = false;
  let gross = null;
  // (die Uhr der Runde steht beim Ruf nach der Szene genau so, dass der Runde noch rest Sekunden für den Umweg bleiben: So
  // hängt nichts daran, wie schnell der Wagen nach dem Halt wieder in Fahrt kommt und ob gerade noch jemand spricht)
  const ruf = g.zwischenRuf.bind(g);
  g.zwischenRuf = (warten) => {
    if (nachSzene && V && g.zwVote === V && !r.ruf) {
      const um = V.opt.map((x) => ({ t: x.t, secs: zwischenUmweg(g.navi, V.haupt, x.t).secs })).sort((a, b) => b.secs - a.secs);
      gross = um[0];
      r.gebaut = um.length === 3 && (fall === 'knapp' || um[0].secs - um[1].secs >= 6);
      g.eco.sinceArrival += g.zwischenRest() - (fall === 'knapp' ? um[0].secs + 2 : (um[0].secs + um[1].secs) / 2);
    }
    ruf(warten);
  };
  const w = rufWartet(S, z, {
    endet: () => (nachSzene = true),
    spaeter: (text) => {
      // der Ruf nach der Szene: Was zur Wahl steht, passt in die Zeit der Runde
      r.ruf = text;
      r.opt = g.zwVote.opt.map((x) => x.t);
      for (const x of g.zwVote.opt) if (Math.max(0, x.umweg) > g.zwischenRest()) r.fehler.push(`${x.t.name} steht mit ${fmt(x.umweg)} s Umweg zur Wahl, der Runde bleiben ${fmt(g.zwischenRest())} s`);
      if (fall === 'knapp') g.later(8, () => (g.eco.sinceArrival += 6));
    },
  });
  if (!w) return null;
  V = w.V;
  r.t = w.t;
  const wahl = g.zwischenWahl.bind(g);
  g.zwischenWahl = () => {
    const v = g.zwVote;
    if (v && v === V) {
      let i = 0;
      v.opt.forEach((x, k) => x.umweg > v.opt[i].umweg && (i = k));
      v.stimmen = v.opt.map((x, k) => (k === i ? 9 : 1));
    }
    wahl();
  };
  S.step(110);
  if (!r.gebaut) return null;
  const aus = S.log.toast.filter((x) => x.t > r.t + 30.5 && /^🛑 Zwischenstopp fällt aus/.test(x.text));
  if (aus.length) r.fehler.push(`„${aus[0].text}“ nach der Abstimmung`);
  if (!r.ruf) r.fehler.push('nach der Szene nicht ausgerufen, obwohl zwei Umwege passen');
  else {
    if (!g.zwischen && !aus.length) r.fehler.push('ausgerufen, aber kein Zwischenstopp');
    if (r.opt.includes(gross.t) !== (fall === 'knapp')) r.fehler.push(`${gross.t.name}, der größte Umweg, ${fall === 'knapp' ? 'fehlt, obwohl er passt' : 'steht zur Wahl, obwohl er nicht mehr passt'}`);
  }
  r.ergebnis = g.zwischen ? g.zwischen.t.name : '–';
  return r;
}
for (const fall of ['einer', 'knapp']) inLagen(17, fall, 2, (nr) => rufNachSzene(fall, nr), (r) => `${r.ruf ? r.ruf.replace(/^Zwischenstopp! /, '') : 'entfällt still'} → ${r.ergebnis}, `);

console.log(`  (${fmt((Date.now() - t0) / 1000)} s)`);
console.log(fails ? `zwischenstopp-test: ${fails} von ${checks} Prüfungen FEHLGESCHLAGEN` : `zwischenstopp-test: alle ${checks} Prüfungen bestanden`);
process.exit(fails ? 1 : 0);
