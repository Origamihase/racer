// Zwischenstopp-Brunnen (Spielspaß-Audit G5, vom Eigentümer am 19.12.2026 in der Reihenfolge G1, G2, G4, G5, G7
// freigegeben): Ist das Navi-Ziel weit, darf der Chat einen Brunnen auf halber Strecke wählen. Mini Adam ruft die
// Abstimmung aus („Eins in den Chat für …, zwei für …“), der Chat schreibt Zahlen, der Brunnen mit den meisten Stimmen
// wird Zwischenziel; dort gibt es eine Folge BrunnenTV mit Ortsspenden, danach geht es von selbst weiter zum Ziel.
//
// Belege (Wissensarchiv):
// - Twitch-Clip „Teslanavi Erklärung“ (31.03.2024, 00:29): Ist das Ziel weit, wird „alles auf der Strecke angefahren“,
//   mit Zwischenstopps und Content vor Ort.
// - Wiki „23.03.2025 Road Trip Schweiz“: Die Community wählt per Abstimmung den Zwischenstopp (vier Vorschläge).
// - YouTube t0DozIeITSU (Mittelalter- und Fantasy-Markt 2025) 12:29: „Eins in den Chat, wenn …, zwei, wenn …“
// - YouTube ul7OBS7nqoM (Dortmund 26.01.2017) 1:37:42: Richtungsabstimmung 1, 2, 3 im Chat; der Chat ist uneinig, man
//   nimmt die letzte Nachricht.
import { places, routeTo, excursion, stateOfNode } from '../map/graph.js';
import { J } from './trip.js';

/**
 * ab: so viele Sekunden Fahrt (im Tempo des Navis, trip.reach) müssen zum Ziel noch vor dem Wagen liegen · runde: so
 * lange läuft die Runde mindestens (eco.sinceArrival), bevor abgestimmt wird – erst wird geboten (mit 40 s legte die
 * Abstimmung das Ziel so früh fest, dass die späten Etappen kürzer wurden als die frühen, tools/zielwahl-test.mjs) ·
 * chance: so oft gibt es in einer Runde, in der es passt, eine Abstimmung (einmal je Runde gewürfelt) · anteil: wo auf
 * dem Weg der Brunnen liegt (Anteil der Fahrzeit bis dorthin) · umweg: höchstens so viele Sekunden länger als der
 * direkte Weg, so gerechnet, wie die Fahrt ihn fährt (zwischenUmweg) · karte: so viel länger darf ihn die Karte
 * schätzen, bevor die Fahrt gefragt wird (sie schätzt ihn oft zu lang) ·
 * optionen: so viele Brunnen stehen zur Wahl (mindestens zwei, sonst keine Abstimmung) · abstimmung: so lange schreibt
 * der Chat seine Zahlen, nachdem Mini Adam zu Ende gesprochen hat · stimmen: so viele Zuschauer stimmen ab · album: so
 * viel Gewicht hat ein Brunnen, der schon im Album steht (Neues gewinnt öfter) · gifts: so viele Ortsspenden gibt es
 * am Zwischenstopp höchstens (am Ziel sind es bis zu acht) · akku: darunter (Prozent) kein Umweg ·
 * takt: so lange darf die ganze Runde samt Zwischenstopp höchstens dauern, im Tempo des Navis gerechnet (der Eigentümer am
 * 19.12.2026: „Über 20min sollte eine Fahrt zum nächsten Ziel nicht dauern“; gut 18 Minuten, weil der Wagen meist
 * langsamer fährt als das Navi rechnet; ein Ladestopp in derselben Runde darf sie länger machen – Entscheidung des
 * Eigentümers 20.12.2026 zu Code-Audit 11 R33, Frage 1, „Runde darf länger werden“: Der Zwischenstopp prüft nur den Akku
 * (akku), keine Reserve für einen Ladestopp; tools/zwischenstopp-test.mjs zählt Runden mit Ladestopp nicht gegen die
 * 20 Minuten) · halt: so viele Sekunden kostet der Halt am Brunnen samt Folge ·
 * blick: so viele Sekunden fährt der Wagen vom Ruf bis zur Wahl weiter zum Ziel der Runde (Ruf etwa 6 s,
 * SYNC_CODE.delay höchstens 13 s und bis 1,5 s, abstimmung, 1 s, dazu Luft für einen Wagen, der schneller fährt als das
 * Navi rechnet): Bis dahin muss der Weg zum Brunnen noch offen sein (zwischenFrei).
 */
export const ZWISCHEN = {
  ab: 540,
  runde: 150,
  // (1: Seit R39-Z1 steht ein Brunnen nur zur Wahl, wenn sein Weg bis zur Wahl offen bleibt – das kostete Abstimmungen.
  // Die Häufigkeit soll bleiben (Entscheidung der Projektkoordination 20.12.2026, R39-Frage 1, Code-Audit 11 R40-D1):
  // gemessen über 64 Streams zu 60 min (Keime 700–763, vier Fahrer) vor R39-Z1 mit 0,7 0,95/h, nach R39-Z1 mit 0,7
  // 0,83/h, mit 1 1,22/h – die gewünschten 1,5/h erreicht auch 1 nicht. Was sonst begrenzt: Je Runde wird nur einmal
  // versucht (zwEtappe), etwa 2,7-mal je Stunde passt alles (Ziel weit genug, Zeit der Runde, Akku, kein Ladestopp, keine
  // Überfahrt, kein Duell), und dann finden sich in gut der Hälfte keine zwei Brunnen auf dem Weg (zwischenOrte: 174
  // Versuche, 80 Abstimmungen). Bis dahin 0,7)
  chance: 1,
  anteil: [0.3, 0.65],
  // (bis zum 22.12.2026 240 und takt 1080, gegen eine Schätzung der Karte, die im Mittel 20 s unter der gefahrenen Zeit
  // lag und bis zu 125 s: Die Häufigkeit soll bleiben, R39-Frage 1 – über 24 Streams zu 60 min, Keime 700–723, fanden
  // sich mit der Schätzung bei 50 % der Versuche zwei Brunnen, genau gerechnet mit 240/1080 bei 41 %, mit 260/1100 bei 50 %)
  umweg: 260,
  karte: 60,
  optionen: 3,
  abstimmung: 14,
  stimmen: [9, 16],
  album: 0.35,
  gifts: 5,
  akku: 40,
  takt: 1100,
  halt: 60,
  blick: 40,
};

/** Was Mini Adam sagt (Stimme 'adam'), was der Chat schreibt, was OMI ansagt. */
export const ZWISCHEN_TEXT = {
  ruf: ['Zwischenstopp! Eins in den Chat für {a}, zwei für {b}.', 'Zwischenstopp! Eins in den Chat für {a}, zwei für {b}, drei für {c}.'],
  // (wer abstimmt, schreibt nur die Zahl – manchmal mit Nachdruck)
  stimme: ['{n}', '{n}', '{n}', '{n}', '{n}!', '{n} {n} {n}', '{n}!!!'],
  // nach dem Ruf, vor dem Ergebnis (Belege: ul7OBS7nqoM 1:37:42, der Chat ist sich nicht einig) – „nicht einig“ nur,
  // wenn schon für zwei Brunnen gestimmt wurde (Stichwort uneinig, FACTS; Code-Audit 11 R40-C2, 20.12.2026: Die Zeile
  // kam zur Halbzeit auch, wenn bis dahin alle dieselbe Zahl geschrieben hatten)
  chat: ['Zwischenstopp? Sehr gut 👍', 'Endlich BrunnenTV unterwegs', '[uneinig] Der Chat ist sich wieder nicht einig 😂'],
  // knapp: Gleichstand, die letzte Nachricht entscheidet (ul7OBS7nqoM 1:37:42)
  knapp: 'Gleichstand im Chat! Die letzte Nachricht entscheidet: {ort}.',
  // gleich: Gleichstand, und die letzte Nachricht galt einem dritten Brunnen – dann zählt die späteste Stimme für einen der beiden
  gleich: 'Gleichstand im Chat! Die spätere Stimme entscheidet: {ort}.',
  ergebnis: 'Der Chat hat gewählt: {ort} mit {n} Stimmen.',
  omi: 'Zwischenstopp: Brunnen in {ort}. Danach weiter nach {ziel}.',
  weiter: 'Weiter zum Ziel: {ziel}.',
  verpasst: 'Zwischenstopp verpasst. Weiter zum Ziel: {ziel}.',
  // fällt die ausgerufene Abstimmung aus, sagt es nur der Rand (Entscheidung des Eigentümers 19.12.2026, G5: „etwa
  // ‚Zwischenstopp fällt aus: Ladestopp geht vor‘. Gesprochen wird nichts.“)
  aus: 'Zwischenstopp fällt aus: {grund}',
  // (zeit: Nach einer Szene passt der Umweg nicht mehr in ZWISCHEN.takt – Entscheidung des Eigentümers 19.12.2026,
  // R27-G-Antwort-i, ziel.js zwischenWahl)
  grund: { laden: 'Ladestopp geht vor', ziel: 'Ziel schon erreicht', neu: 'neues Navi-Ziel', still: 'keine Stimmen im Chat', zeit: 'keine Zeit mehr' },
  da: ['Zwischenstopp! 🛑⛲', 'BrunnenTV unterwegs 😍', 'Der Chat hat gewählt, der Chat bekommt seinen Brunnen'],
};

/** Gemerkte Routen zu Zielen (routeTo ist eine Suche über die ganze Karte; dieselben Ziele kommen wieder). */
const ZU = new Map();
function zuZiel(place) {
  let r = ZU.get(place);
  if (!r) {
    if (ZU.size >= 16) ZU.clear();
    ZU.set(place, (r = routeTo(place, true)));
  }
  return r;
}

// Orte, die eigentlich Rasthöfe sind (etwa „Haidt (Rasthof)“): kein Zwischenstopp, der Chat stimmt über Orte ab
const RASTHOF = /\(Rasthof\)/;

/**
 * Die Brunnen, die als Zwischenstopp zur Wahl stehen: Orte, die auf dem Weg zum Ziel liegen (ZWISCHEN.anteil der
 * Fahrzeit bis dorthin, höchstens ZWISCHEN.umweg Sekunden Umweg, nur über Straßen), noch nicht in diesem Stream
 * besucht, nicht das Ziel und nicht der Ort, in dem der Wagen gerade ist. Vorgewählt auf der Karte (graph.js): vom Wagen
 * zum Ort (D, trip.distances), dort hinein und wieder heraus, vom Ort zum Ziel (routeTo). Liefert bis zu
 * ZWISCHEN.optionen Ziele (navi.targets) mit Gewicht, verschieden weit auf dem Weg, oder weniger.
 * Der Umweg zählt, wie die Fahrt ihn fährt (zwischenUmweg, wie bei den Geboten: Game.pickBidTarget): Die Karte
 * rechnet ab dem Knoten des Abschnitts und in jede Richtung – steht der Wagen in einem Ort oder hinter einer Gabelung,
 * kann die Fahrt dorthin viel weiter sein. Code-Audit 11 R33-Z1, 20.12.2026: Keim 721 (zügig) hatte eben an der Ladesäule
 * in Fulda geladen; die Karte nannte Kirchheim 205 s entfernt, die Fahrt 471 s, zur Wahl stand es mit „136 s Umweg“ – es
 * waren 372 s, und die Runde dauerte 21,9 Minuten. Bis zum 22.12.2026 fragte das Spiel die Fahrt nur nach dem Weg zum
 * Brunnen, die Weiterfahrt schätzte die Karte: Von Bad Hersfeld (84 s Umweg genannt) waren es 154 s.
 * Bis zur Wahl fährt der Wagen weiter zum Ziel der Runde: Ein Brunnen, dessen Weg sich so bald von dem zum Ziel trennt,
 * dass die Fahrt die Weiterfahrt dorthin bis zur Wahl festlegt (zwischenFrei), steht nicht zur Wahl. Code-Audit 11
 * R39-Z1, 20.12.2026: Keim 704 (mittel) verließ einen Ladepark bei Bamberg, beim Ruf lag Coburg 214 s entfernt, zur
 * Wahl stand es mit 184 s Umweg; 18 s später legte die Fahrt am Knoten hinter dem Zubringer die Weiterfahrt zum Ziel
 * Kirchheim fest, Coburg lag hinter einer Wende 511 s entfernt. Der Chat wählte Coburg, gefahren waren es 523 s Umweg,
 * und die Runde dauerte 24,7 Minuten.
 * umweg (je Brunnen): der Umweg in Sekunden. Beim Ruf und bei der Wahl rechnet das Spiel ihn neu (ziel.js).
 * @param {object} nv das Navi (navi.js) · @param {object} D trip.distances(true) · @param {()=>number} rnd
 * @param {Set<string>|null} album Orte im Album (navi.albumOrte) · @param {number} umwegMax so viele Sekunden Umweg
 * höchstens (die Zeit, die der Runde bleibt; ZWISCHEN.takt)
 */
export function zwischenOrte(nv, D, rnd = Math.random, album = null, umwegMax = ZWISCHEN.umweg) {
  const ziel = nv.target;
  if (!ziel) return [];
  // (fährt das Navi zum Ziel der Runde übers Wasser, gibt es keine Abstimmung: Der Umweg zählt gegen diesen Weg, die Karte
  // hier kennt nur den über Straßen – siehe zwischenUmweg)
  const zumZiel = direkterWeg(nv, ziel);
  if (zumZiel.ueber.length) return [];
  const direkt = D.toPlace(ziel.place);
  if (!Number.isFinite(direkt.secs) || direkt.hops > 0) return [];
  const R = zuZiel(ziel.place);
  const [lo, hi] = ZWISCHEN.anteil;
  const here = nv.trip.section;
  const cand = [];
  for (const t of nv.targets) {
    const p = t.place;
    if (p === ziel.place || p === nv.trip.home || nv.been.has(p) || t.special) continue;
    // (ein Rasthof ist kein Ort mit Brunnen auf dem Weg, sondern ein Halt an der Autobahn)
    if (RASTHOF.test(places[p].name)) continue;
    if (here && here.kind === 'stadt' && here.place === p) continue;
    const hin = D.toPlace(p);
    if (!Number.isFinite(hin.secs) || hin.hops > 0) continue;
    const anteil = hin.secs / direkt.secs;
    if (anteil < lo || anteil > hi) continue;
    const st = stateOfNode(places[p].node);
    const weiter = R.secs[st];
    if (!Number.isFinite(weiter)) continue;
    const umweg = hin.secs + excursion(p).secs + weiter - direkt.secs;
    if (umweg > umwegMax + ZWISCHEN.karte) continue;
    const neu = album && album.has(places[p].key) ? ZWISCHEN.album : 1;
    cand.push({ t, anteil, umweg, w: neu * (1 + Math.log2(places[p].n || 1)) * (1 - (0.5 * Math.max(0, umweg)) / ZWISCHEN.umweg) });
  }
  // gewürfelt nach Gewicht, die Orte nicht zu nah beieinander (verschiedene Stellen auf dem Weg)
  const out = [];
  while (out.length < ZWISCHEN.optionen && cand.length) {
    const sum = cand.reduce((s, c) => s + c.w, 0);
    let r = rnd() * sum;
    let i = 0;
    while (i < cand.length - 1 && (r -= cand[i].w) > 0) i++;
    const c = cand.splice(i, 1)[0];
    const u = zwischenUmweg(nv, ziel, c.t, zumZiel);
    if (!(u.secs <= umwegMax) || !u.frei) continue;
    c.umweg = u.secs;
    out.push(c);
    for (let k = cand.length - 1; k >= 0; k--) if (Math.abs(cand[k].anteil - c.anteil) < 0.04) cand.splice(k, 1);
  }
  return out.sort((a, b) => a.anteil - b.anteil);
}

/** Der direkte Weg zum Ziel der Runde, wie das Navi ihn von hier fährt (navi.js zielSetzen: auch mit einer Überfahrt). */
const direkterWeg = (nv, ziel) => nv.trip.whatIf(ziel.place, nv.opening);
/**
 * Der Umweg über den Ort t zum Ziel der Runde, wie die Fahrt ihn von hier fährt (trip.whatIf mit danach): secs: so viele
 * Sekunden (im Tempo des Navis) dauert der Weg durch den Ort hindurch und weiter zum Ziel länger als der direkte, nie
 * weniger als 0 · frei: Der Weg zum Brunnen bleibt bis zur Wahl offen (zwischenFrei), und beide Wege führen nur über
 * Straßen. zumZiel: der direkte Weg, wenn er schon gerechnet ist.
 * (Beide im selben Modus wie das Navi. Bis zum 22.12.2026 zählten hier nur Straßen: Von Halsskov nach Malente fährt das
 * Navi in 689 s mit der Fähre, über Straßen wären es 1371 s; Flensburg stand mit 181 s Umweg zur Wahl, gefahren waren es
 * 863 s, und die Runde hätte 29 Minuten gedauert – von Codex bei der Durchsicht gefunden)
 */
export function zwischenUmweg(nv, ziel, t, zumZiel = direkterWeg(nv, ziel)) {
  const ueber = nv.trip.whatIf(t.place, nv.opening, ziel.place);
  const frei = !zumZiel.ueber.length && !ueber.ueber.length && zwischenFrei(nv, zumZiel, ueber);
  return { secs: Math.max(0, ueber.secs - zumZiel.secs), frei };
}

/**
 * Bleibt der Weg zum Brunnen (zum, trip.whatIf) bis zur Wahl offen? Er trennt sich vom Weg zum Ziel der Runde (zumZiel)
 * an einer Gabelung oder einem Knoten; die Weiterfahrt dort legt die Fahrt J.lock (Gabelung) bzw. J.lockNode (Knoten)
 * vorher fest. Liegt diese Stelle innerhalb dessen, was der Wagen in ZWISCHEN.blick Sekunden fährt (trip.voraus), ist der
 * Brunnen bei der Wahl nur noch über eine Wende zu erreichen (R39-Z1).
 */
export function zwischenFrei(nv, zumZiel, zum) {
  const A = zumZiel.legs;
  const B = zum.legs;
  const gleich = (a, b) => a.sec === b.sec || (a.sec.kind === b.sec.kind && a.sec.de === b.sec.de && a.sec.node === b.sec.node && a.sec.place === b.sec.place && Math.abs(a.s0 - b.s0) < 1);
  let k = 0;
  while (k < A.length && k < B.length && gleich(A[k], B[k])) k++;
  if (k >= A.length || k >= B.length) return true;
  const gabel = k > 0 && (A[k - 1].fork || B[k - 1].fork);
  return B[k].s0 - (gabel ? J.lock : J.lockNode) > nv.trip.voraus(ZWISCHEN.blick);
}
