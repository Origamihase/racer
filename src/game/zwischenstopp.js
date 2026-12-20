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

/**
 * ab: so viele Sekunden Fahrt (im Tempo des Navis, trip.reach) müssen zum Ziel noch vor dem Wagen liegen · runde: so
 * lange läuft die Runde mindestens (eco.sinceArrival), bevor abgestimmt wird – erst wird geboten (mit 40 s legte die
 * Abstimmung das Ziel so früh fest, dass die späten Etappen kürzer wurden als die frühen, tools/zielwahl-test.mjs) ·
 * chance: so oft gibt es in einer Runde, in der es passt, eine Abstimmung (einmal je Runde gewürfelt) · anteil: wo auf
 * dem Weg der Brunnen liegt (Anteil der Fahrzeit bis dorthin) · umweg: höchstens so viele Sekunden länger als der direkte Weg (Karte) ·
 * optionen: so viele Brunnen stehen zur Wahl (mindestens zwei, sonst keine Abstimmung) · abstimmung: so lange schreibt
 * der Chat seine Zahlen, nachdem Mini Adam zu Ende gesprochen hat · stimmen: so viele Zuschauer stimmen ab · album: so
 * viel Gewicht hat ein Brunnen, der schon im Album steht (Neues gewinnt öfter) · gifts: so viele Ortsspenden gibt es
 * am Zwischenstopp höchstens (am Ziel sind es bis zu acht) · akku: darunter (Prozent) kein Umweg ·
 * takt: so lange darf die ganze Runde samt Zwischenstopp höchstens dauern, im Tempo des Navis gerechnet (der Eigentümer am
 * 19.12.2026: „Über 20min sollte eine Fahrt zum nächsten Ziel nicht dauern“; 18 Minuten, weil der Wagen meist
 * langsamer fährt als das Navi rechnet) · halt: so viele Sekunden kostet der Halt am Brunnen samt Folge.
 */
export const ZWISCHEN = {
  ab: 540,
  runde: 150,
  chance: 0.7,
  anteil: [0.3, 0.65],
  umweg: 240,
  optionen: 3,
  abstimmung: 14,
  stimmen: [9, 16],
  album: 0.35,
  gifts: 5,
  akku: 40,
  takt: 1080,
  halt: 60,
};

/** Was Mini Adam sagt (Stimme 'adam'), was der Chat schreibt, was OMI ansagt. */
export const ZWISCHEN_TEXT = {
  ruf: ['Zwischenstopp! Eins in den Chat für {a}, zwei für {b}.', 'Zwischenstopp! Eins in den Chat für {a}, zwei für {b}, drei für {c}.'],
  // (wer abstimmt, schreibt nur die Zahl – manchmal mit Nachdruck)
  stimme: ['{n}', '{n}', '{n}', '{n}', '{n}!', '{n} {n} {n}', '{n}!!!'],
  // nach dem Ruf, vor dem Ergebnis (Belege: ul7OBS7nqoM 1:37:42, der Chat ist sich nicht einig)
  chat: ['Zwischenstopp? Sehr gut 👍', 'Endlich BrunnenTV unterwegs', 'Der Chat ist sich wieder nicht einig 😂'],
  // knapp: Gleichstand, die letzte Nachricht entscheidet (ul7OBS7nqoM 1:37:42)
  knapp: 'Gleichstand im Chat! Die letzte Nachricht entscheidet: {ort}.',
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
 * besucht, nicht das Ziel und nicht der Ort, in dem der Wagen gerade ist. Gerechnet auf der Karte (graph.js): vom Wagen
 * zum Ort (D, trip.distances), dort hinein und wieder heraus, vom Ort zum Ziel (routeTo). Liefert bis zu
 * ZWISCHEN.optionen Ziele (navi.targets) mit Gewicht, verschieden weit auf dem Weg, oder weniger.
 * Der Weg zum Ort zählt, wie die Fahrt ihn fährt (trip.whatIf, wie bei den Geboten: Game.pickBidTarget): Die Karte
 * rechnet ab dem Knoten des Abschnitts und in jede Richtung – steht der Wagen in einem Ort oder hinter einer Gabelung,
 * kann die Fahrt dorthin viel weiter sein. Code-Audit 11 R33-Z1, 20.12.2026: Keim 721 (zügig) hatte eben an der Ladesäule
 * in Fulda geladen; die Karte nannte Kirchheim 205 s entfernt, die Fahrt 471 s, zur Wahl stand es mit „136 s Umweg“ – es
 * waren 372 s, und die Runde dauerte 21,9 Minuten.
 * @param {object} nv das Navi (navi.js) · @param {object} D trip.distances(true) · @param {()=>number} rnd
 * @param {Set<string>|null} album Orte im Album (navi.albumOrte) · @param {number} umwegMax so viele Sekunden Umweg
 * höchstens (die Zeit, die der Runde bleibt; ZWISCHEN.takt)
 */
export function zwischenOrte(nv, D, rnd = Math.random, album = null, umwegMax = ZWISCHEN.umweg) {
  const ziel = nv.target;
  if (!ziel) return [];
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
    if (umweg > umwegMax) continue;
    const neu = album && album.has(places[p].key) ? ZWISCHEN.album : 1;
    cand.push({ t, anteil, umweg, hin: hin.secs, w: neu * (1 + Math.log2(places[p].n || 1)) * (1 - (0.5 * Math.max(0, umweg)) / ZWISCHEN.umweg) });
  }
  // (die Fahrt zum Ziel der Runde, wie die Fahrt sie rechnet: ihr Vorlauf gegenüber der Karte – Rest des Abschnitts, Weg
  // aus dem Ort – steckt auch im Weg zum Brunnen; nur was der Weg zum Brunnen darüber hinaus länger ist, ist Umweg)
  const vorlauf = cand.length ? nv.trip.whatIf(ziel.place, true).secs - direkt.secs : 0;
  // gewürfelt nach Gewicht, die Orte nicht zu nah beieinander (verschiedene Stellen auf dem Weg)
  const out = [];
  while (out.length < ZWISCHEN.optionen && cand.length) {
    const sum = cand.reduce((s, c) => s + c.w, 0);
    let r = rnd() * sum;
    let i = 0;
    while (i < cand.length - 1 && (r -= cand[i].w) > 0) i++;
    const c = cand.splice(i, 1)[0];
    // (fährt die Fahrt weiter zum Brunnen, als die Karte meint, ist der Umweg um so viel länger – passt er dann nicht
    // mehr, steht der Ort nicht zur Wahl; kürzer rechnet ihn die Fahrt nie, die Karte bleibt die vorsichtige Schätzung)
    const mehr = nv.trip.whatIf(c.t.place, true).secs - c.hin - vorlauf;
    if (mehr > 0) c.umweg += mehr;
    if (!(c.umweg <= umwegMax)) continue;
    delete c.hin;
    out.push(c);
    for (let k = cand.length - 1; k >= 0; k--) if (Math.abs(cand[k].anteil - c.anteil) < 0.04) cand.splice(k, 1);
  }
  return out.sort((a, b) => a.anteil - b.anteil);
}
