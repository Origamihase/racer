// Prüfstand der Zielwahl: Auf welche Orte bietet der Chat, und welche Ziele erreicht ein Stream? (navi.js ETAPPEN,
// der Eigentümer am 29.11.2026: Abwechslung, keine Stadt doppelt, nahe Städte für den schnellen Erfolg, ferne für
// einen langen Stream, die Entfernung wächst mit dem Stream.)
//   node tools/zielwahl-test.mjs [Streams (24)] [Minuten je Stream (75)] [log: jede Etappe ausgeben]
// Simulierte Streams (tools/stream-sim.mjs: das echte Spiel auf der echten Karte, mit echtem Akku und Ladestopps), vier
// Fahrertypen. Geprüft wird:
// 1. Kein Gebot nennt einen Ort, an dessen Brunnen der Wagen in diesem Stream schon stand, oder den Startort.
// 2. Ziel-Takt (seit 19.12.2026, navi.js TAKT; der Eigentümer: „Über 20min sollte eine Fahrt zum nächsten Ziel nicht
//    dauern - außer man verfahrt sich :)“): Die Runden nach der ersten dauern beim zügigen und mittleren Fahrer
//    10 bis 20 Minuten, kaum eine länger; und der Chat will mit dem Stream weiter (die Wunschzeit wächst: in derselben
//    Lage später weiter als in der Etappe 1), ohne dass die erreichten Ziele kürzer werden.
// 3. Mischung: Die Gebote streuen über den Takt (nah und weiter), kaum eins liegt außerhalb.
// 4. Weiterziehen: Selten liegt ein erreichtes Ziel im Umkreis eines früheren Ziels dieses Streams (oder des Startorts).
// 5. Album: Wer in früheren Streams schon an einem Brunnen BrunnenTV gemacht hat, kommt im nächsten Stream seltener
//    wieder dorthin (der Chat weiß es; das Album im Spielstand).
// 6. Akku: Kein Stream bleibt mit leerem Akku liegen, auch wenn die Etappen lang werden.
// 7. Übersee (seit 17.12.2026): Ein kleiner Teil der Gebote fliegt (navi.js ETAPPEN flug), und manche Streams fliegen
//    wirklich – nicht keiner und nicht jeder. Entfernungen misst der Prüfstand wie die Bieter (navi.js bidKm: Straße und
//    ein Viertel jeder Fähre, ohne Flüge); die Grenzen 2. bis 4. gelten für die Gebote ohne Flug.
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { places } from '../src/map/graph.js';
import { ETAPPEN, TAKT, etappeKm, etappeSecs, bidKm, bidSecs, taktFenster } from '../src/game/navi.js';

// (40 statt 24 Streams seit 06.12.2026: Mit 24 schwankte der Median der späten Etappen je nach Fahrweise um die Grenze
// von 100 km – 97 bei Keim 500, 109 und 122 bei 600 und 700; mit 40 liegt er stabil darüber)
const N = Number(process.argv[2]) || 40;
const MIN = Number(process.argv[3]) || 75;
const KEIM = Number(process.env.KEIM) || 500; // erster Keim (KEIM=600 node … prüft andere Streams)
const LOG = process.argv[4] === 'log';

// Grenzen (gemessen am 29.11.2026, siehe Ausgabe; wer an ETAPPEN dreht, liest die Zahlen dort ab). Am 08.12.2026 über
// acht Gegenproben mit verschobenem Zufall (npm run ruettel) nachgemessen und mit Abstand gesetzt: Die späten Etappen
// lagen im Median zwischen 95 und 150 km – die meisten sind Etappe 4 mit Wunsch 96 km, also stand die alte Grenze von
// 100 km mitten in der Streuung, und eine fremde Änderung am Zufall (PR #168) machte den Prüfstand rot.
const GRENZEN = {
  runde: [10, 17], // Median der Runden ab Etappe 1 (zügig und mittel) in Minuten (gemessen 19.12.2026: 14,6)
  lang: 0.05, // höchstens so viele dieser Runden über 20 Minuten (gemessen 0 bis 3 %)
  // Steigerung (Audit 11, Befund Steigerung): Bis dahin musste der Median der Fahrzeit der erreichten Ziele der Etappen
  // 4–6 das 1,05-fache der Etappen 1–2 sein. Die Wunschzeit wächst um ein Fünftel, die Gewichte der Bieter im Fenster
  // des Takts (taktFenster) aber nur um knapp 6 %, nach der Nachrechnung der Runde (TAKT reserve) um knapp 3 %: Über
  // acht Läufe (main 75dfd7d und Audit-Zweig edab3d8, Rüttel 0 bis 3) lag das Verhältnis der erreichten Ziele zwischen
  // 0,945 und 1,061, je Lauf ±0,02 bis ±0,04 (Bootstrap über die Streams) – die Grenze stand mitten in der Streuung,
  // auf main fiel der Prüfstand unter Rüttel 1, 2 und 3 durch (der Ziel-Takt vom 19.12.2026 senkte die Grenze darum auf
  // 0,95; die CI maß dort auch 0,995). Seitdem zweierlei:
  steigt: 1.03, // Median über alle Gebote der Etappen 4–6: mittlere Fahrzeit nach den Gewichten der Bieter in genau dieser Lage, geteilt durch dieselbe mit der Wunschzeit der Etappe 1 (steigerung; gemessen 1,057, ohne Steigerung 1,000)
  kuerzer: 0.85, // die erreichten Ziele: Median der Etappen 4–6 mindestens so viel mal 1–2 (gemessen 0,945 bis 1,061, siehe oben)
  streuung: 180, // Abstand zwischen dem 10. und 90. Perzentil der Fahrzeit der Gebote ab Etappe 1 in s (gemessen 385)
  weit: 0.06, // höchstens so viele über TAKT.max (nur, wo kaum ein Ort im Takt liegt)
  zurueck: 0.14, // Anteil der Ankünfte im Umkreis eines früheren Ziels, nicht des letzten (6–10 %)
  album: 0.85, // Anteil der Gebote auf Album-Orte mit Album höchstens so viel wie ohne (das 0,57- bis 0,73-fache)
  // Gebote mit Flug ab Etappe 1, Streams mit Flug, nachgelegte Streams. Seit dem Ziel-Takt (19.12.2026) bietet ein
  // Flug-Bieter nur, wenn ein Ort hinter einem Flug in 10 bis 20 Minuten erreichbar ist (navi.js d.flug): auf main am
  // 19.12.2026 1,7 % der Gebote, mit leicht verschobenem Zufall (veraltet-test, PR 277) 0,7 % – die alte Untergrenze
  // von 1 % stand mitten in der Streuung. Geprüft wird, dass es Flug-Gebote gibt und sie selten bleiben.
  flug: { gebote: [0.003, 0.12], streams: [0.02, 0.5], nach: 60 },
};
let fails = 0;
const ok = (cond, msg) => {
  if (cond) return;
  fails++;
  if (fails <= 20) console.error('FEHLER: ' + msg);
};
const luft = (a, b) => {
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
const q = (a, p) => {
  if (!a.length) return NaN;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.floor(p * (s.length - 1))];
};
const fmt = (x, d = 0) => (Number.isFinite(x) ? x.toFixed(d).replace('.', ',') : '–');
const umkreis = (k) => Math.min(ETAPPEN.neuland.km[1], Math.max(ETAPPEN.neuland.km[0], ETAPPEN.neuland.part * etappeKm(k)));

/**
 * Steigerung in der Lage selbst (2.): Wohin will der Chat jetzt, in der Etappe des Streams, und wohin in genau
 * derselben Lage (Ort, Weg, Budget der Runde, besuchte Orte) mit der Wunschzeit der Etappe 1? Liefert das Verhältnis
 * der mittleren Fahrzeit (bidSecs, nach den Gewichten von candidates; ohne die Bieter für Übersee), ohne und mit der
 * Grenze, mit der pickBidTarget nachrechnet. Ein Verhältnis je Gebot statt der Fahrzeit der Gebote selbst: Ohne den
 * Wurf, welcher Ort es wird, streut es kaum (Median 1,056 bis 1,060 über acht Läufe). Würfelt nicht und ändert den
 * Stream nicht: Liste, Schlüssel und Gewichte von candidates werden danach zurückgestellt (neu gerechnet statt
 * zurückgestellt, verliefen die Streams anders – die Liste hält ihren Stand zwischen zwei Rechnungen).
 */
function steigerung(nv) {
  const D = nv.trip.distances();
  const cap = taktFenster(nv.budget).hi - TAKT.reserve;
  const mittel = (etappe) => {
    nv.etappe = etappe;
    let w = 0;
    let ws = 0;
    let wk = 0;
    let wsk = 0;
    for (const t of nv.candidates()) {
      const to = D.toPlace(t.place);
      if (to.flights > 0) continue;
      const x = bidSecs(to);
      w += t.weight;
      ws += t.weight * x;
      if (x <= cap) {
        wk += t.weight;
        wsk += t.weight * x;
      }
    }
    return [ws / w, wsk / wk];
  };
  const e = nv.etappe;
  const vorher = { list: nv.list, key: nv.listKey, w: nv.targets.map((t) => t.weight) };
  const a = mittel(e);
  const b = mittel(1);
  nv.etappe = e;
  nv.list = vorher.list;
  nv.listKey = vorher.key;
  nv.targets.forEach((t, i) => (t.weight = vorher.w[i]));
  return [a[0] / b[0], a[1] / b[1]];
}

/**
 * Ein Stream: Liefert die erreichten Ziele (Ortsindex, Etappe, Kartenkilometer vom vorigen Ziel, Minuten der Runde)
 * und die Gebote (Kartenkilometer von dort, wo der Wagen gerade war).
 */
function stream(driver, seed, album = null) {
  const sim = makeStream({ driver, seed, endless: true, charge: true, album });
  const g = sim.game;
  const nv = g.navi;
  const been = new Set([sim.trip.home]);
  const out = { legs: [], bids: [], wunsch: [], empty: 0, home: sim.trip.home, flog: false };
  const overbid = nv.overbid.bind(nv);
  nv.overbid = (s, bidder, inc, target) => {
    const to = sim.trip.distances().toPlace(target.place);
    out.bids.push({ km: bidKm(to), secs: bidSecs(to), flug: to.flights > 0, etappe: nv.etappe, place: target.place });
    if (!nv.opening && nv.etappe >= 4 && nv.etappe <= 6) out.wunsch.push(steigerung(nv));
    ok(!been.has(target.place), `Keim ${seed}: Gebot auf ${target.name}, dort stand der Wagen schon (oder der Stream begann dort)`);
    return overbid(s, bidder, inc, target);
  };
  let tvN = 0;
  let D = null;
  let t0 = 0;
  for (let s = 0; s < MIN * 60; s++) {
    if (!sim.step(1)) break;
    if (sim.p.battery <= 0.5 && !g.charging) out.empty++;
    const L = sim.log.tv;
    if (L.length > tvN) {
      tvN = L.length;
      const e = L[L.length - 1];
      if (!(e.n > 0) || !nv.reached) continue;
      const place = nv.reached.place;
      if (been.has(place) && place !== sim.trip.home) continue;
      out.legs.push({ place, etappe: out.legs.length, km: D ? bidKm(D.toPlace(place)) : NaN, secs: D ? bidSecs(D.toPlace(place)) : NaN, min: (g.t - t0) / 60, fahrer: driver.name });
      if (D && D.toPlace(place).flights > 0) out.flog = true;
      been.add(place);
      D = sim.trip.distances();
      t0 = g.t;
    }
  }
  return out;
}

const fahrer = [DRIVERS.mittel, DRIVERS.zuegig, DRIVERS.gemuetlich, DRIVERS.troedler];
const t0 = Date.now();
const runs = [];
for (let n = 0; n < N; n++) {
  const r = stream(fahrer[n % 4], KEIM + n);
  runs.push(r);
  if (LOG) console.log(`Keim ${KEIM + n} ${fahrer[n % 4].name}: ` + r.legs.map((l) => `${places[l.place].name} ${fmt(l.km)} km ${fmt(l.min, 1)} min`).join(' → '));
}

// 2. Ziel-Takt
const legs = runs.flatMap((r) => r.legs.filter((l) => l.etappe >= 1));
const by = (a, b) => legs.filter((l) => l.etappe >= a && l.etappe <= b);
const flott = legs.filter((l) => l.fahrer === DRIVERS.zuegig.name || l.fahrer === DRIVERS.mittel.name);
const minR = q(flott.map((l) => l.min), 0.5);
const lang = flott.filter((l) => l.min > 20).length / flott.length;
ok(minR >= GRENZEN.runde[0] && minR <= GRENZEN.runde[1], `Runden (zügig, mittel) im Median ${fmt(minR, 1)} min (erlaubt ${GRENZEN.runde[0]}–${GRENZEN.runde[1]})`);
ok(lang <= GRENZEN.lang, `${fmt(100 * lang)} % der Runden (zügig, mittel) über 20 Minuten (erlaubt ${100 * GRENZEN.lang} %)`);
const secsF = q(by(1, 2).map((l) => l.secs), 0.5);
const secsS = q(by(4, 6).map((l) => l.secs), 0.5);
ok(secsS >= GRENZEN.kuerzer * secsF, `Die Ziele werden kürzer: Etappen 4–6 im Median ${fmt(secsS)} s Fahrt, Etappen 1–2 ${fmt(secsF)} s`);
const wunsch = [0, 1].map((i) => q(runs.flatMap((r) => r.wunsch.map((x) => x[i])).filter(Number.isFinite), 0.5));
ok(wunsch[0] >= GRENZEN.steigt, `Keine Steigerung: In derselben Lage will der Chat in den Etappen 4–6 im Median nur das ${fmt(wunsch[0], 3)}-fache der Fahrzeit der Etappe 1`);

// 3. Mischung der Gebote (ab Etappe 1; die erste Runde bietet nur auf nahe Orte, OPENING) – ohne die Flüge (7.)
const alle = runs.flatMap((r) => r.bids.filter((b) => b.etappe >= 1));
const bids = alle.filter((b) => !b.flug);
// (das Fenster rückt mit der Runde näher – TAKT round –, darum streuen die Gebote auch unter TAKT.min)
const streuung = q(bids.map((b) => b.secs), 0.9) - q(bids.map((b) => b.secs), 0.1);
const weit = bids.filter((b) => b.secs > TAKT.max).length / bids.length;
ok(streuung >= GRENZEN.streuung, `Die Gebote streuen kaum: 10. bis 90. Perzentil ${fmt(streuung)} s (mindestens ${GRENZEN.streuung} s)`);
ok(weit <= GRENZEN.weit, `Zu viele Gebote außerhalb des Takts: ${fmt(100 * weit)} % über ${TAKT.max} s`);

// 4. Weiterziehen
let zurueck = 0;
let zaehl = 0;
for (const r of runs) {
  const region = [r.home];
  for (const l of r.legs) {
    if (l.etappe >= 1) {
      zaehl++;
      const R = umkreis(l.etappe - 1);
      if (region.slice(0, -1).some((i) => luft(places[i], places[l.place]) < R)) zurueck++;
    }
    region.push(l.place);
  }
}
ok(zurueck / zaehl <= GRENZEN.zurueck, `Der Stream pendelt: ${zurueck} von ${zaehl} Zielen lagen im Umkreis eines früheren (${fmt((100 * zurueck) / zaehl)} %)`);

// 7. Übersee
const flugS = runs.filter((r) => r.flog).length / runs.length;
ok(flugS <= GRENZEN.flug.streams[1], `Streams mit Flug ${fmt(100 * flugS)} % (höchstens ${100 * GRENZEN.flug.streams[1]} %)`);
// „nicht keiner“: Geflogen wird in ein bis drei von 40 Streams (gemessen 0 bis 2 je nach Zufall, 19.12.2026). Bei so
// wenigen ist „keiner“ kein Befund, sondern Pech (P ≈ 0,2 bei einem Mittel von 1,5 – jede Änderung am Zufall irgendwo
// machte den Stand rot, zuletzt der Zwischenstopp). Darum: Flog keiner, kommen bis zu GRENZEN.flug.nach weitere Streams
// dazu, bis einer fliegt; erst wenn auch dort keiner fliegt, fliegt das Spiel wirklich nicht mehr.
let nach = 0;
if (flugS < GRENZEN.flug.streams[0]) {
  let flog = false;
  for (; nach < GRENZEN.flug.nach && !flog; nach++) flog = stream(fahrer[nach % 4], KEIM + N + nach).flog;
  ok(flog, `Streams mit Flug: keiner von ${N + nach} (erwartet einer in etwa 25)`);
}

// 1./6. Wiederholung und Akku
const doppelt = runs.reduce((s, r) => s + r.legs.length - new Set(r.legs.map((l) => l.place)).size, 0);
ok(doppelt === 0, `${doppelt} Ziele wurden im selben Stream zweimal erreicht`);
const leer = runs.reduce((s, r) => s + r.empty, 0);
ok(leer === 0, `Akku leer: ${leer} Sekunden ohne Ladestrom`);

// 5. Album: derselbe Stream noch einmal, im Album die Ziele dreier anderer Streams (als wären sie vorher gelaufen) –
// gegen den Stream ohne Album: Wie viele seiner Ziele kennt das Album?
let mit = 0;
let ohne = 0;
let ziele = 0;
let gOhne = 0;
let gMit = 0;
const geboteMitAlbum = [];
const AN = N - 3; // alle Streams, die drei Nachfolger haben
for (let n = 0; n < AN; n++) {
  const vorher = [1, 2, 3].flatMap((k) => runs[n + k].legs.map((l) => ({ p: places[l.place].key })));
  const keys = new Set(vorher.map((e) => e.p));
  const bs = stream(fahrer[n % 4], KEIM + n, vorher);
  geboteMitAlbum.push(...bs.bids.filter((x) => x.etappe >= 1));
  const b = bs.legs;
  ohne += runs[n].legs.filter((l) => keys.has(places[l.place].key)).length;
  mit += b.filter((l) => keys.has(places[l.place].key)).length;
  ziele += b.length;
  gOhne += runs[n].bids.filter((x) => keys.has(places[x.place].key)).length / Math.max(1, runs[n].bids.length);
  gMit += bs.bids.filter((x) => keys.has(places[x.place].key)).length / Math.max(1, bs.bids.length);
}
// (gemessen an den Geboten, nicht an den Ankünften: Gut 30 Ankünfte schwanken mit jeder neuen Chatzeile oder
// Durchsage um ein Drittel, 29.11.2026 – die über tausend Gebote zeigen die Wirkung des Albums verlässlich)
ok(gMit <= GRENZEN.album * gOhne, `Album: ${fmt((100 * gMit) / AN, 1)} % der Gebote auf Orte aus früheren Streams, ohne Album ${fmt((100 * gOhne) / AN, 1)} %`);

// Schon eine andere Durchsage verschiebt bei den seltenen Flügen die Quote merklich (Ortsbrunnen
// ohne Album bei Start um 18 Uhr 4 von 1405, um 10 Uhr 3 von 1397). Für die Mindestquote die beiden
// festen Gruppen zählen, nie die vom ersten Flug abhängige Nachspielzeit. In jeder Gruppe für sich
// muss es weiterhin Fluggebote geben und sie müssen selten bleiben.
const flugOhne = alle.length - bids.length;
const flugMit = geboteMitAlbum.filter((b) => b.flug).length;
for (const [gruppe, n, gesamt] of [['ohne Album', flugOhne, alle.length], ['mit Album', flugMit, geboteMitAlbum.length]]) {
  ok(n > 0 && n / gesamt <= GRENZEN.flug.gebote[1], `Gebote mit Flug ${gruppe}: ${n}/${gesamt}`);
}
const geboteZahl = alle.length + geboteMitAlbum.length;
const flugZahl = flugOhne + flugMit;
const flugG = flugZahl / geboteZahl;
ok(flugG >= GRENZEN.flug.gebote[0] && flugG <= GRENZEN.flug.gebote[1], `Gebote mit Flug ${flugZahl}/${geboteZahl} = ${fmt(100 * flugG, 2)} % (erlaubt ${100 * GRENZEN.flug.gebote[0]}–${100 * GRENZEN.flug.gebote[1]} %)`);

const ank = runs.reduce((s, r) => s + r.legs.length, 0);
const zeile = [];
for (let k = 1; k <= 8; k++) {
  const a = by(k, k);
  if (a.length >= 3) zeile.push(`${k}: ${fmt(q(a.map((l) => l.secs), 0.5))} s/${fmt(q(a.map((l) => l.min), 0.5), 1)} min (${a.length}×, Wunsch ${fmt(etappeSecs(k))} s)`);
}
console.log(`Zielwahl: ${N} Streams zu ${MIN} min in ${fmt((Date.now() - t0) / 1000)} s · ${ank} Ankünfte (${fmt(ank / N / (MIN / 60), 1)}/h), ${doppelt} doppelt`);
console.log(`  Etappen (Median Fahrzeit im Tempo des Navis vom vorigen Ziel / Dauer der Runde): ${zeile.join(' · ')}`);
console.log(`  Steigerung: in derselben Lage will der Chat in den Etappen 4–6 im Median das ${fmt(wunsch[0], 3)}-fache der Fahrzeit der Etappe 1 (nach dem Fenster der Runde ${fmt(wunsch[1], 3)}), erreicht Etappen 4–6 zu 1–2 ${fmt(secsS / secsF, 3)}`);
console.log(`  Runden zügig und mittel: Median ${fmt(minR, 1)} min, 90 % ${fmt(q(flott.map((l) => l.min), 0.9), 1)} min, längste ${fmt(Math.max(...flott.map((l) => l.min)), 1)} min, über 20 min ${fmt(100 * lang)} % · alle Fahrer: Median ${fmt(q(legs.map((l) => l.min), 0.5), 1)} min, längste ${fmt(Math.max(...legs.map((l) => l.min)), 1)} min`);
console.log(`  Gebote ab Etappe 1: ${bids.length}, über ${TAKT.max} s ${fmt(100 * weit, 1)} %, Median ${fmt(q(bids.map((b) => b.secs), 0.5))} s (10 % ${fmt(q(bids.map((b) => b.secs), 0.1))}, 90 % ${fmt(q(bids.map((b) => b.secs), 0.9))})`);
console.log(`  Weiterziehen: ${zurueck} von ${zaehl} Zielen im Umkreis eines früheren (${fmt((100 * zurueck) / zaehl)} %) · Album: ${AN} Streams nach je drei früheren, Gebote auf frühere Orte mit Album ${fmt((100 * gMit) / AN, 1)} %, ohne ${fmt((100 * gOhne) / AN, 1)} %, Wiederkehr mit Album ${mit}, ohne ${ohne} (von ${ziele} Zielen) · Akku leer: ${leer} s`);
console.log(`  Übersee: ${flugZahl}/${geboteZahl} Gebote ab Etappe 1 mit Flug (${fmt(100 * flugG, 2)} %, davon ${flugOhne} ohne und ${flugMit} mit Album), ${runs.filter((r) => r.flog).length} von ${runs.length} Streams flogen${nach ? ` (nachgelegt: ${nach} Streams bis zum ersten Flug)` : ''}`);
console.log(fails ? `${fails} Fehler` : 'alles in Ordnung');
process.exit(fails ? 1 : 0);
