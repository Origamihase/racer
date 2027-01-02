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
//    wieder dorthin (der Chat weiß es; das Album im Spielstand). Bei jedem Gebot in derselben Lage nachgerechnet: die
//    Gewichte der Bieter mit dem Album dreier früherer Streams und ohne.
// 6. Akku: Kein Stream bleibt mit leerem Akku liegen, auch wenn die Etappen lang werden.
// 7. Übersee (seit 17.12.2026): Ein kleiner Teil der Gebote fliegt (navi.js ETAPPEN flug; nach den Gewichten der Bieter,
//    nicht nach dem Glück der Würfel), nicht jeder Stream fliegt, und wer dorthin will, kommt an: In gebauten Lagen fällt
//    das Gebot auf einen Ort in Übersee, und dort gibt es BrunnenTV. Entfernungen misst der Prüfstand wie die Bieter
//    (navi.js bidKm: Straße und ein Viertel jeder Fähre, ohne Flüge); die Grenzen 2. bis 4. gelten für die Gebote ohne
//    Flug.
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { J } from '../src/game/trip.js';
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
  // höchstens so viele dieser Runden über 20 Minuten: gemessen am 22.12.2026 über zwölf Läufe 0 bis 5 %, im Mittel 1,6 %, bei
  // gut 80 Runden je Lauf. Die Grenze von 5 % davor (gemessen 0 bis 3 %) lag damit in der Streuung. Ohne das Zeitbudget der
  // Runde (navi.js TAKT round) sind es 17 %
  lang: 0.09,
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
  // Orte aus dem Album: ihr Anteil an den Gewichten der Bieter mit Album höchstens so viel mal wie ohne, in derselben Lage
  // (gemessen 22.12.2026: 0,46 bis 0,48 über vier Läufe, je Stream 0,37 bis 0,50). Bis dahin fuhr der Prüfstand 37 Streams
  // ein zweites Mal, mit Album, und verglich die Gebote beider Serien (0,57 bis 0,73, Grenze 0,85) – die Hälfte seiner Zeit
  album: 0.65,
  // gebote: Anteil der Gebote mit Flug ab Etappe 1, erwartet nach den Gewichten der Bieter – seit dem Ziel-Takt (19.12.2026)
  // bietet ein Flug-Bieter nur, wenn ein Ort hinter einem Flug in 10 bis 20 Minuten erreichbar ist (navi.js d.flug).
  // Gemessen 22.12.2026: 2,5 bis 3,1 % über vier Läufe, je Stream 0,7 bis 15 %. Bis dahin zählte der Prüfstand die
  // gewürfelten Gebote (0,3 bis 2,4 % je nach Zufall), legte darunter 20 Streams nach und bis zu 60 weitere, bis einer flog
  // streams: so viele Streams fliegen höchstens (gemessen 0 bis 3 von 40)
  flug: { gebote: [0.01, 0.12], streams: 0.5 },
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
 * f rechnet etwas in der Lage nach, in der gerade geboten wird: Es darf Etappe (nv.etappe) und Album (nv.earlier) ändern
 * und die Liste der Bieter neu rechnen lassen (candidates). Danach ist alles wie vorher, auch Liste, Schlüssel und Gewichte
 * (neu gerechnet statt zurückgestellt, verliefen die Streams anders – die Liste hält ihren Stand zwischen zwei
 * Rechnungen). Gewürfelt wird dabei nicht.
 */
function inDerLage(nv, f) {
  const vorher = { etappe: nv.etappe, earlier: nv.earlier, list: nv.list, listKey: nv.listKey };
  const w = nv.targets.map((t) => t.weight);
  try {
    return f();
  } finally {
    Object.assign(nv, vorher);
    nv.targets.forEach((t, i) => (t.weight = w[i]));
  }
}

/**
 * Steigerung in der Lage selbst (2.): Wohin will der Chat jetzt, in der Etappe des Streams, und wohin in genau
 * derselben Lage (Ort, Weg, Budget der Runde, besuchte Orte) mit der Wunschzeit der Etappe 1? Liefert das Verhältnis
 * der mittleren Fahrzeit (bidSecs, nach den Gewichten von candidates; ohne die Bieter für Übersee), ohne und mit der
 * Grenze, mit der pickBidTarget nachrechnet. Ein Verhältnis je Gebot statt der Fahrzeit der Gebote selbst: Ohne den
 * Wurf, welcher Ort es wird, streut es kaum (Median 1,056 bis 1,060 über acht Läufe).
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
  return inDerLage(nv, () => {
    const a = mittel(nv.etappe);
    const b = mittel(1);
    return [a[0] / b[0], a[1] / b[1]];
  });
}

/** Anteil der Orte, für die passt(ort) gilt, an den Gewichten der Bieter (list: die Liste von candidates). */
function anteil(list, passt) {
  let w = 0;
  let a = 0;
  for (const t of list) {
    w += t.weight;
    if (passt(t.place)) a += t.weight;
  }
  return a / w;
}

/**
 * Album in der Lage selbst (5.): Anteil der Orte, die im Album frueher stehen (navi.js earlier), an den Gewichten der
 * Bieter – mit diesem Album und ohne.
 */
function albumAnteil(nv, frueher) {
  const mit = (earlier) =>
    inDerLage(nv, () => {
      nv.earlier = earlier;
      nv.listKey = '';
      return anteil(nv.candidates(), (p) => frueher.has(places[p].key));
    });
  return [mit(frueher), mit(new Map())];
}

/**
 * Ein Stream: Liefert die erreichten Ziele (Ortsindex, Etappe, Kartenkilometer vom vorigen Ziel, Minuten der Runde)
 * und die Gebote (Kartenkilometer von dort, wo der Wagen gerade war; uebersee: Anteil der Orte hinter einem Flug an den
 * Gewichten der Bieter). frueher: das Album früherer Streams (navi.js earlier) – album: albumAnteil je Gebot.
 */
function stream(driver, seed, frueher = null) {
  const sim = makeStream({ driver, seed, endless: true, charge: true });
  const g = sim.game;
  const nv = g.navi;
  const been = new Set([sim.trip.home]);
  const out = { legs: [], bids: [], wunsch: [], album: [], empty: 0, home: sim.trip.home, flog: false };
  const overbid = nv.overbid.bind(nv);
  nv.overbid = (s, bidder, inc, target) => {
    const D = sim.trip.distances();
    const to = D.toPlace(target.place);
    const uebersee = nv.etappe >= 1 ? anteil(nv.list, (p) => D.toPlace(p).flights > 0) : 0;
    out.bids.push({ km: bidKm(to), secs: bidSecs(to), flug: to.flights > 0, uebersee, etappe: nv.etappe, place: target.place });
    if (!nv.opening && nv.etappe >= 4 && nv.etappe <= 6) out.wunsch.push(steigerung(nv));
    if (frueher && nv.etappe >= 1) out.album.push(albumAnteil(nv, frueher));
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

// Erstes Gebot nach dem Ausparken (#541). Eine schon gebaute Abfahrt führt von Binz erst
// nach Stralsund und zurück. In Reutte und Elend ist erst der zweite Knoten das Problem.
{
  for (const [von, tabu] of [
    ['Binz', ['Prora']], ['Bad Salzig', ['Koblenz']], ['Bielefeld', ['Herford']],
    ['Reutte (Österreich)', ['Schwangau']], ['Elend', ['Torfhaus', 'Wieda']],
    ['Celle', []], ['Jämsä', []],
  ]) {
    const p = places.find((q) => q.name === von);
    const { trip, game } = makeStream({ start: p.node, place: p.i, seed: 2 });
    trip.update(83.47, J.L0, 14);
    const nv = game.navi;
    nv.budget = TAKT.erste - 8;
    const vorher = trip.cur.sections.slice();
    const version = trip.version;
    const ziele = () => nv.candidates().map((t) => t.name);
    const angebot = ziele();
    ok(angebot.length >= 2 && tabu.every((s) => !angebot.includes(s)), `${von}: erste Wahl ${angebot.join(', ')}`);
    // Für das nächste Gebot an genau derselben Stelle gilt wieder die normale Wahl.
    nv.changes = 1;
    const normal = ziele();
    ok(tabu.every((s) => normal.includes(s)), `${von}: Filter gilt noch beim Überbieten`);
    if (!tabu.length) ok(angebot.join('|') === normal.join('|'), von + ': Wahl ohne zwei Alternativen verändert');
    ok(trip.version === version && vorher.length === trip.cur.sections.length && vorher.every((c, i) => trip.cur.sections[i] === c),
      von + ': erste Wahl verändert die Straße');
  }
}

// Mindestens die Hälfte und mehr als acht Kilometer. Nur innerhalb der Restzeit auffüllen.
{
  const { trip, game } = makeStream({ seed: 2 });
  const nv = game.navi;
  nv.pool = () => [0, 1, 2].map((place) => ({ place }));
  const gebote = (km, kurz, zeit) => {
    nv.budget = zeit;
    trip.whatIf = (i) => ({ secs: [240, 300, 440][i], km: i ? 20 : km });
    trip.freierStart = (i) => ({ km: i ? 20 : kurz });
    return [...nv.nearby(trip, null, []).keys()].join(',');
  };
  ok(gebote(30, 20, 440) === '1,2', 'genau 50 % Umweg oder genau passende Zeit übersehen');
  ok(gebote(29.99, 20, 440) === '0,1', 'weniger als 50 % Umweg gestrichen');
  ok(gebote(24, 16, 440) === '0,1', 'genau acht Kilometer Umweg gestrichen');
  ok(gebote(30, 20, 439) === '0,1', 'Ersatz liegt außerhalb der Restzeit');
  nv.target = { place: 1 };
  ok(gebote(30, 20, 440) === '0,1', 'bereits gesetztes Ziel verändert');
  nv.target = null;
  trip.post = 0;
  ok(gebote(30, 20, 440) === '0,1', 'Ladesäule als Umweg gewertet');
  trip.post = -1;
  trip.stop = 0;
  ok(gebote(30, 20, 440) === '0,1', 'Ladepark als Umweg gewertet');
}

const fahrer = [DRIVERS.mittel, DRIVERS.zuegig, DRIVERS.gemuetlich, DRIVERS.troedler];
const t0 = Date.now();
const runs = [];
for (let n = 0; n < N; n++) {
  // (ab dem vierten Stream mit dem Album der drei davor, so wie das Spiel es aus dem Spielstand liest)
  const album = n >= 3 ? runs.slice(n - 3).flatMap((r) => r.legs.map((l) => ({ p: places[l.place].key }))) : null;
  const frueher = album && makeStream({ driver: fahrer[n % 4], seed: KEIM + n, album }).game.navi.earlier;
  if (album) ok(frueher.size === new Set(album.map((e) => e.p)).size, `Keim ${KEIM + n}: Das Navi kennt ${frueher.size} Orte aus dem Album, darin stehen ${new Set(album.map((e) => e.p)).size}`);
  const r = stream(fahrer[n % 4], KEIM + n, frueher);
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
const flugG = alle.reduce((s, x) => s + x.uebersee, 0) / alle.length;
const flugS = runs.filter((r) => r.flog).length / runs.length;
ok(flugG >= GRENZEN.flug.gebote[0] && flugG <= GRENZEN.flug.gebote[1], `Gebote mit Flug nach den Gewichten der Bieter ${fmt(100 * flugG, 1)} % (erlaubt ${100 * GRENZEN.flug.gebote[0]}–${100 * GRENZEN.flug.gebote[1]} %)`);
ok(flugS <= GRENZEN.flug.streams, `Streams mit Flug ${fmt(100 * flugS)} % (höchstens ${100 * GRENZEN.flug.streams} %)`);
/**
 * Der Chat will nach Übersee: Unterwegs in der Nähe des Flughafens fällt das Gebot auf einen Ort hinter einem Flug, der
 * zur Wahl steht (den beliebtesten, den zweiten … je nach nr), und niemand überbietet es. Liefert den Ort und ob es dort
 * BrunnenTV gab, oder null, wenn keiner zur Wahl stand. (Bis zum 22.12.2026 legte der Prüfstand Streams nach, bis einer von
 * selbst flog – ein bis drei von 40 –, bis zu 60.)
 */
function nachUebersee(driver, nr, start) {
  const ort = places.find((p) => p.name === start);
  const sim = makeStream({ driver, seed: KEIM + nr, endless: true, charge: true, start: ort.node, place: ort.i });
  const g = sim.game;
  const nv = g.navi;
  if (!sim.step(60)) return null;
  // (die erste Runde ist vorbei, der Chat bietet in der Etappe, ab der es Bieter für Übersee gibt)
  nv.opening = false;
  nv.etappe = ETAPPEN.flug.ab;
  const D = sim.trip.distances();
  const orte = g.bidTargets().filter((t) => D.toPlace(t.place).flights > 0).sort((a, b) => b.weight - a.weight);
  if (!orte.length) return null;
  const ziel = orte[nr % orte.length];
  g.duel = null;
  g.bidPlan = { kind: 'step', increment: 20, delay: 0 };
  g.pickBidTarget = () => ziel;
  g.changeNavi(false);
  delete g.pickBidTarget;
  g.eco.cutRace();
  g.bidPlan = { kind: 'step', increment: 10, delay: 3000 };
  g.T.bid = 3000;
  const da = () => sim.log.tv.some((e) => e.n > 0 && e.name === ziel.name);
  for (let s = 0; s < 2400 && !da(); s++) if (!sim.step(1)) break;
  return { ziel, da: da() };
}
const fluege = [];
for (const [i, start] of ['Erlensee', 'Mainz', 'Darmstadt'].entries()) {
  const f = nachUebersee(fahrer[i % 4], i, start);
  ok(!!f, `Übersee: ab ${start} steht kein Ort hinter einem Flug zur Wahl`);
  if (!f) continue;
  ok(f.da, `Übersee: ab ${start} auf ${f.ziel.name} geboten, dort nie BrunnenTV`);
  fluege.push(`${start} → ${f.ziel.name}`);
}

// 1./6. Wiederholung und Akku
const doppelt = runs.reduce((s, r) => s + r.legs.length - new Set(r.legs.map((l) => l.place)).size, 0);
ok(doppelt === 0, `${doppelt} Ziele wurden im selben Stream zweimal erreicht`);
const leer = runs.reduce((s, r) => s + r.empty, 0);
ok(leer === 0, `Akku leer: ${leer} Sekunden ohne Ladestrom`);

// 5. Album
const imAlbum = [0, 1].map((i) => runs.reduce((s, r) => s + r.album.reduce((a, x) => a + x[i], 0), 0));
const albumG = runs.reduce((s, r) => s + r.album.length, 0);
ok(albumG > 0 && imAlbum[0] <= GRENZEN.album * imAlbum[1], `Album: Orte aus früheren Streams haben mit Album ${fmt((100 * imAlbum[0]) / albumG, 1)} % der Gewichte, ohne ${fmt((100 * imAlbum[1]) / albumG, 1)} % (${albumG} Gebote)`);

const ank = runs.reduce((s, r) => s + r.legs.length, 0);
const zeile = [];
for (let k = 1; k <= 8; k++) {
  const a = by(k, k);
  if (a.length >= 3) zeile.push(`${k}: ${fmt(q(a.map((l) => l.secs), 0.5))} s/${fmt(q(a.map((l) => l.min), 0.5), 1)} min (${a.length}×, Wunsch ${fmt(etappeSecs(k))} s)`);
}
console.log(`Zielwahl: ${N} Streams zu ${MIN} min in ${fmt((Date.now() - t0) / 1000)} s · ${ank} Ankünfte (${fmt(ank / N / (MIN / 60), 1)}/h), ${doppelt} doppelt`);
console.log(`  Etappen (Median Fahrzeit im Tempo des Navis vom vorigen Ziel / Dauer der Runde): ${zeile.join(' · ')}`);
console.log(`  Steigerung: in derselben Lage will der Chat in den Etappen 4–6 im Median das ${fmt(wunsch[0], 3)}-fache der Fahrzeit der Etappe 1 (nach dem Fenster der Runde ${fmt(wunsch[1], 3)}), erreicht Etappen 4–6 zu 1–2 ${fmt(secsS / secsF, 3)}`);
console.log(`  Runden zügig und mittel: Median ${fmt(minR, 1)} min, 90 % ${fmt(q(flott.map((l) => l.min), 0.9), 1)} min, längste ${fmt(Math.max(...flott.map((l) => l.min)), 1)} min, über 20 min ${fmt(100 * lang)} % von ${flott.length} · alle Fahrer: Median ${fmt(q(legs.map((l) => l.min), 0.5), 1)} min, längste ${fmt(Math.max(...legs.map((l) => l.min)), 1)} min`);
console.log(`  Gebote ab Etappe 1: ${bids.length}, über ${TAKT.max} s ${fmt(100 * weit, 1)} %, Median ${fmt(q(bids.map((b) => b.secs), 0.5))} s (10 % ${fmt(q(bids.map((b) => b.secs), 0.1))}, 90 % ${fmt(q(bids.map((b) => b.secs), 0.9))})`);
console.log(`  Weiterziehen: ${zurueck} von ${zaehl} Zielen im Umkreis eines früheren (${fmt((100 * zurueck) / zaehl)} %) · Album: Orte aus drei früheren Streams mit Album ${fmt((100 * imAlbum[0]) / albumG, 1)} % der Gewichte, ohne ${fmt((100 * imAlbum[1]) / albumG, 1)} % (das ${fmt(imAlbum[0] / imAlbum[1], 2)}-fache, ${albumG} Gebote) · Akku leer: ${leer} s`);
console.log(`  Übersee: ${fmt(100 * flugG, 1)} % der Gebote ab Etappe 1 nach den Gewichten der Bieter, gewürfelt ${alle.filter((x) => x.flug).length} von ${alle.length} · ${runs.filter((r) => r.flog).length} von ${runs.length} Streams flogen · gebaut: ${fluege.join(', ')}`);
console.log(fails ? `${fails} Fehler` : 'alles in Ordnung');
process.exit(fails ? 1 : 0);
