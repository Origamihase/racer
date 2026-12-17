// Prüfstand der Zielwahl: Auf welche Orte bietet der Chat, und welche Ziele erreicht ein Stream? (navi.js ETAPPEN,
// der Eigentümer am 29.11.2026: Abwechslung, keine Stadt doppelt, nahe Städte für den schnellen Erfolg, ferne für
// einen langen Stream, die Entfernung wächst mit dem Stream.)
//   node tools/zielwahl-test.mjs [Streams (24)] [Minuten je Stream (75)] [log: jede Etappe ausgeben]
// Simulierte Streams (tools/stream-sim.mjs: das echte Spiel auf der echten Karte, mit echtem Akku und Ladestopps), vier
// Fahrertypen. Geprüft wird:
// 1. Kein Gebot nennt einen Ort, an dessen Brunnen der Wagen in diesem Stream schon stand, oder den Startort.
// 2. Steigerung: Die ersten beiden Etappen nach der ersten Runde sind kurz (schneller Erfolg), ab der vierten sind sie
//    deutlich länger – gemessen an der Strecke, die das Ziel vom vorigen entfernt lag, und an der Dauer der Runde.
// 3. Mischung: Ein Teil der Gebote will nah (kurzer Weg zum nächsten Brunnen), ein Teil weit, kaum eins sehr weit.
// 4. Weiterziehen: Selten liegt ein erreichtes Ziel im Umkreis eines früheren Ziels dieses Streams (oder des Startorts).
// 5. Album: Wer in früheren Streams schon an einem Brunnen BrunnenTV gemacht hat, kommt im nächsten Stream seltener
//    wieder dorthin (der Chat weiß es; das Album im Spielstand).
// 6. Akku: Kein Stream bleibt mit leerem Akku liegen, auch wenn die Etappen lang werden.
// 7. Übersee (seit 17.12.2026): Ein kleiner Teil der Gebote fliegt (navi.js ETAPPEN flug), und manche Streams fliegen
//    wirklich – nicht keiner und nicht jeder. Entfernungen misst der Prüfstand wie die Bieter (navi.js bidKm: Straße und
//    ein Viertel jeder Fähre, ohne Flüge); die Grenzen 2. bis 4. gelten für die Gebote ohne Flug.
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { places } from '../src/map/graph.js';
import { ETAPPEN, etappeKm, bidKm } from '../src/game/navi.js';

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
  frueh: { km: 60, min: 13 }, // Median der Etappen 1–2: höchstens so lang (gemessen 40–44 km, 9,3–11,3 min)
  spaet: { km: 80, faktor: 1.8 }, // Median der Etappen 4–6: mindestens so lang und so viel länger als 1–2 (95–150 km, 2,4- bis 3,7-fach)
  kurz: [0.12, 0.45], // Anteil der Gebote ab Etappe 1 unter 45 km (28–33 %)
  weit: 0.06, // höchstens so viele über 400 km (0,3–1,2 %)
  zurueck: 0.14, // Anteil der Ankünfte im Umkreis eines früheren Ziels, nicht des letzten (6–10 %)
  album: 0.85, // Anteil der Gebote auf Album-Orte mit Album höchstens so viel wie ohne (das 0,57- bis 0,73-fache)
  flug: { gebote: [0.02, 0.12], streams: [0.05, 0.5] }, // Gebote mit Flug ab Etappe 1 (6,3 %), Streams mit Flug (8 von 40)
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
 * Ein Stream: Liefert die erreichten Ziele (Ortsindex, Etappe, Kartenkilometer vom vorigen Ziel, Minuten der Runde)
 * und die Gebote (Kartenkilometer von dort, wo der Wagen gerade war).
 */
function stream(driver, seed, album = null) {
  const sim = makeStream({ driver, seed, endless: true, charge: true, album });
  const g = sim.game;
  const nv = g.navi;
  const been = new Set([sim.trip.home]);
  const out = { legs: [], bids: [], empty: 0, home: sim.trip.home, flog: false };
  const overbid = nv.overbid.bind(nv);
  nv.overbid = (s, bidder, inc, target) => {
    const to = sim.trip.distances().toPlace(target.place);
    out.bids.push({ km: bidKm(to), flug: to.flights > 0, etappe: nv.etappe, place: target.place });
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
      out.legs.push({ place, etappe: out.legs.length, km: D ? bidKm(D.toPlace(place)) : NaN, min: (g.t - t0) / 60 });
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

// 2. Steigerung
const legs = runs.flatMap((r) => r.legs.filter((l) => l.etappe >= 1));
const by = (a, b) => legs.filter((l) => l.etappe >= a && l.etappe <= b);
const frueh = by(1, 2);
const spaet = by(4, 6);
const kmF = q(frueh.map((l) => l.km), 0.5);
const kmS = q(spaet.map((l) => l.km), 0.5);
const minF = q(frueh.map((l) => l.min), 0.5);
ok(kmF <= GRENZEN.frueh.km, `Die ersten Etappen sind zu lang: Median ${fmt(kmF)} km (erlaubt ${GRENZEN.frueh.km})`);
ok(minF <= GRENZEN.frueh.min, `Die ersten Etappen dauern zu lange: Median ${fmt(minF, 1)} min (erlaubt ${GRENZEN.frueh.min})`);
ok(kmS >= GRENZEN.spaet.km && kmS >= GRENZEN.spaet.faktor * kmF, `Keine Steigerung: Etappen 4–6 im Median ${fmt(kmS)} km, Etappen 1–2 ${fmt(kmF)} km`);

// 3. Mischung der Gebote (ab Etappe 1; die erste Runde bietet nur auf nahe Orte, OPENING) – ohne die Flüge (7.)
const alle = runs.flatMap((r) => r.bids.filter((b) => b.etappe >= 1));
const bids = alle.filter((b) => !b.flug);
const kurz = bids.filter((b) => b.km < ETAPPEN.kurzKm[1]).length / bids.length;
const weit = bids.filter((b) => b.km > 400).length / bids.length;
ok(kurz >= GRENZEN.kurz[0] && kurz <= GRENZEN.kurz[1], `Anteil naher Gebote ${fmt(100 * kurz)} % (erlaubt ${100 * GRENZEN.kurz[0]}–${100 * GRENZEN.kurz[1]} %)`);
ok(weit <= GRENZEN.weit, `Zu viele sehr weite Gebote: ${fmt(100 * weit)} % über 400 km`);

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
const flugG = alle.filter((b) => b.flug).length / alle.length;
const flugS = runs.filter((r) => r.flog).length / runs.length;
ok(flugG >= GRENZEN.flug.gebote[0] && flugG <= GRENZEN.flug.gebote[1], `Gebote mit Flug ${fmt(100 * flugG, 1)} % (erlaubt ${100 * GRENZEN.flug.gebote[0]}–${100 * GRENZEN.flug.gebote[1]} %)`);
ok(flugS >= GRENZEN.flug.streams[0] && flugS <= GRENZEN.flug.streams[1], `Streams mit Flug ${fmt(100 * flugS)} % (erlaubt ${100 * GRENZEN.flug.streams[0]}–${100 * GRENZEN.flug.streams[1]} %)`);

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
const AN = N - 3; // alle Streams, die drei Nachfolger haben
for (let n = 0; n < AN; n++) {
  const vorher = [1, 2, 3].flatMap((k) => runs[n + k].legs.map((l) => ({ p: places[l.place].key })));
  const keys = new Set(vorher.map((e) => e.p));
  const bs = stream(fahrer[n % 4], KEIM + n, vorher);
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

const ank = runs.reduce((s, r) => s + r.legs.length, 0);
const zeile = [];
for (let k = 1; k <= 8; k++) {
  const a = by(k, k);
  if (a.length >= 3) zeile.push(`${k}: ${fmt(q(a.map((l) => l.km), 0.5))} km/${fmt(q(a.map((l) => l.min), 0.5), 1)} min (${a.length}×, Wunsch ${fmt(etappeKm(k))} km)`);
}
console.log(`Zielwahl: ${N} Streams zu ${MIN} min in ${fmt((Date.now() - t0) / 1000)} s · ${ank} Ankünfte (${fmt(ank / N / (MIN / 60), 1)}/h), ${doppelt} doppelt`);
console.log(`  Etappen (Median Kartenkilometer vom vorigen Ziel / Dauer der Runde): ${zeile.join(' · ')}`);
console.log(`  Etappen 1–2: ${fmt(kmF)} km, ${fmt(minF, 1)} min · Etappen 4–6: ${fmt(kmS)} km, ${fmt(q(spaet.map((l) => l.min), 0.5), 1)} min`);
console.log(`  Gebote ab Etappe 1: ${bids.length}, unter ${ETAPPEN.kurzKm[1]} km ${fmt(100 * kurz)} %, über 400 km ${fmt(100 * weit, 1)} %, Median ${fmt(q(bids.map((b) => b.km), 0.5))} km (10 % ${fmt(q(bids.map((b) => b.km), 0.1))}, 90 % ${fmt(q(bids.map((b) => b.km), 0.9))})`);
console.log(`  Weiterziehen: ${zurueck} von ${zaehl} Zielen im Umkreis eines früheren (${fmt((100 * zurueck) / zaehl)} %) · Album: ${AN} Streams nach je drei früheren, Gebote auf frühere Orte mit Album ${fmt((100 * gMit) / AN, 1)} %, ohne ${fmt((100 * gOhne) / AN, 1)} %, Wiederkehr mit Album ${mit}, ohne ${ohne} (von ${ziele} Zielen) · Akku leer: ${leer} s`);
console.log(`  Übersee: ${fmt(100 * flugG, 1)} % der Gebote ab Etappe 1 mit Flug, ${runs.filter((r) => r.flog).length} von ${runs.length} Streams flogen`);
console.log(fails ? `${fails} Fehler` : 'alles in Ordnung');
process.exit(fails ? 1 : 0);
