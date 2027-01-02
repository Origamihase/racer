// Das ferngesteuerte Navi: Zuschauer überbieten sich (in Zehnern), das Ziel wechselt automatisch, die Route wird neu
// berechnet – manchmal mit „Bitte wenden“ über die nächste Ausfahrt. Jedes Gebot nennt einen echten Ort der Karte;
// Weg, Entfernung und Ankunft gehören der Fahrt (trip.js). Geboten wird in game.js (updateNavi/changeNavi).
import { INSIDER_ORTE } from '../data.js';
import { fmtEuro } from '../util.js';
import { places, stateOfNode } from '../map/graph.js';
import { fmtRoad, fmtDistance } from '../map/navroute.js';
import { goalName } from '../world/kit/layout.js';
import { episodesByPlace } from './album.js';

/**
 * Wohin ein Bieter will: Gewicht eines Orts = Etappe × Bekanntheit × Neuheit (der Eigentümer am 29.11.2026:
 * „Abwechslung bei der Wahl der Zielstadt. Der Chat kann natürlich auch wissen, in welcher Stadt wir schon waren. Der
 * Chat stimmt normalerweise auch für weit entfernte Städte ab, damit der Stream lang ist. Für das Spiel hier sind aber
 * auch nahe Städte gut, da der Spieler einen schnellen Erfolg erhält. Finde den Sweetspot.“ – „Vielleicht ist eine
 * Steigerung der Entfernung eine gute Idee, da damit auch der Schwierigkeitsgrad wächst.“).
 *
 * - Etappe: Nach der ersten Runde (OPENING, nur nahe Orte) bietet der Chat im Ziel-Takt (TAKT, seit 19.12.2026): nur
 *   auf Orte, die im Tempo des Navis 11 bis 16 Minuten entfernt sind (später in der Runde näher), und mit jeder
 *   Ankunft etwas weiter (die Wunschzeit wächst von 12 auf 15 Minuten) – so wächst der Schwierigkeitsgrad, aber keine
 *   Fahrt zu einem Ziel dauert mehr als 20 Minuten. Die Gebote verteilen sich um die Wunschzeit (log-normal, Streuung sigma; pull gleicht aus,
 *   dass es weiter weg mehr Orte gibt). Dazu zwei Arten Bieter, die es in jedem Chat gibt: MIX.kurz will schnell den
 *   nächsten Brunnen (die nächsten Orte im Takt), MIX.fern will den Stream lang machen (das obere Ende des Takts). Die
 *   Anteile gelten für die Gebote, egal wie viele Orte in jedem Bereich liegen (je Bereich normiert); gibt es in einem
 *   keinen Ort, teilen sich die anderen seinen Anteil. Näher als minKm Kartenkilometer bietet niemand.
 * - Bekanntheit: Streams im Community-Wiki (places[].n), gedämpft als 1 + log2(n) – Frankfurt am Main 8, Kassel 4,6,
 *   die allermeisten Orte 1. Ungedämpft ginge fast jedes Gebot nach Frankfurt, Köln und Hamburg.
 * - Neuheit – der Chat weiß, wo der Stream schon war: Ein Ort, an dessen Brunnen der Wagen in diesem Stream stand (auch
 *   der Startort), steht nicht mehr zur Wahl. Durchgefahrene Orte zählen passed. Orte im Umkreis um
 *   ein früheres Ziel dieses Streams oder den Startort (nicht um das letzte: dort steht der Wagen ja) zählen
 *   neuland.factor (Umkreis: part mal die Etappe, zwischen km[0] und km[1]) – der Stream soll weiterziehen, nicht
 *   in derselben Gegend hin und her pendeln. Und jede BrunnenTV-Folge an einem Ort in früheren Streams (das Album im Spielstand) senkt sein Gewicht um frueher.factor, höchstens
 *   bis frueher.floor: Über viele Streams kommen so neue Brunnen ins Album, die Klassiker bleiben möglich.
 * - Überfahrten (der Eigentümer am 17.12.2026: „Auch Luftfracht nach Übersee“): Ein Gebot darf über jede Fähre, den
 *   Autozug nach Sylt, den Eurotunnel und die Luftfracht ab Frankfurt führen, wie das Navi am günstigsten fährt
 *   (graph.js COST: geflogen wird nur, wohin keine Straße und keine Fähre führt). Als Entfernung zählt die Straße
 *   (drive) und von jeder Fähre und jedem Autozug ueber mal ihre Kartenkilometer: Die Überfahrt kostet weder Akku noch
 *   Fahrzeit, aber der Chat sieht auf der Karte, wie weit es übers Meer geht. (Gemessen am 17.12.2026 mit Streams
 *   aus Norddeutschland: Zählte nur die Straße, böte er fast jedes Mal über die Ostsee – Oslo läge ab Kiel so nah wie
 *   Eckernförde, 17 von 18 Streams setzten über; zählte die ganze Fähre, kaum einer, 2 von 18. Mit einem Viertel
 *   setzt etwa jeder dritte über, meist nach Helgoland oder Sylt, manchmal nach Kopenhagen, Göteborg oder Oslo.) Orte,
 *   die einen Flug mehr brauchen als die nächsten (von Europa aus Übersee, Madeira und Teneriffa; aus den USA zurück
 *   nach Europa), bietet eine vierte Art Bieter: flug.share der Gebote ab der Etappe flug.ab, in Übersee (der Startort
 *   liegt hinter einem Flug) flug.heim ab jeder Etappe – jeder solche Ort gleich nach Bekanntheit und Neuheit, sofern
 *   der Weg dorthin (zum Flughafen und vom Flughafen zum Ort, gezählt wie oben) im Takt liegt (TAKT).
 *   Wo kein Ort ohne Flug zu erreichen ist (Kapstadt, Funchal, Jerewan, Santo Domingo Este, São Vicente), sind schon die
 *   nächsten Orte die Flüge heim: Dort gibt es diese Art nicht. Solange eine Überfahrt schon feststeht (der Wagen ist
 *   auf dem Weg zu ihrem Terminal), ruhen die Gebote (crossingLocked).
 * - Vorlieben (vorliebe, der Schlüssel ist special aus INSIDER_ORTE): Siegen (oft geboten, setzt sich fast nie durch)
 *   und Trier (2021 zweimal angesteuert, nie erreicht) kommen selten. Nach Gifhorn will der Chat unbedingt, bis dort eine
 *   Folge im Album steht: Am 03.05.2018 bekam „Gifhorn … Die Revanche“ bei den Ortsspenden 1.302,01 €, darunter die bis
 *   dahin höchste Einzelspende (Wiki „03.05.2018 Magdeburg“). Nur dort stehen die Großfamilie und der Hausmeister (Wünsche des
 *   Eigentümers, 22.12.2026), und ohne diese Vorliebe kam kaum jemand hin: In fünf Streams zu 45 Minuten, der erste ab
 *   Erlensee, waren es 2 von 32 Spielern, mit ihr sind es 11 von 32. Von allen Geboten gelten ihm dann 2 %.
 * Nie zur Wahl steht das aktuelle Ziel (economy.pickTarget). Gemessen mit tools/zielwahl-test.mjs (simulierte Streams,
 * Grenzen dort); die Regeln der Überfahrten prüft tools/ueberfahrten-test.mjs.
 */
export const ETAPPEN = {
  start: 35, grow: 1.4, max: 250,
  minKm: 12,
  passed: 0.5,
  neuland: { km: [20, 40], part: 0.6, factor: 0.1 },
  frueher: { factor: 0.45, floor: 0.25 },
  ueber: 0.25,
  flug: { ab: 2, share: 0.05, heim: 0.35 },
  vorliebe: { siegen: 0.25, trier: 0.4, gifhorn: 12 },
};

/**
 * Der Ziel-Takt (Spielspaß-Audit G1; der Eigentümer am 19.12.2026 zu Gate 1: „Zehn bis 20 Minuten.“ – „Das erste Ziel
 * kann auch schneller erreicht werden.“ – „Über 20min sollte eine Fahrt zum nächsten Ziel nicht dauern - außer man
 * verfahrt sich :)“). Nach der ersten Runde (OPENING, im Schnitt sieben Minuten) bietet der Chat nur auf Orte, die im
 * Tempo des Navis (graph.js PACE, wie trip.reach; bidSecs) zwischen min und max Sekunden entfernt sind – max bleibt
 * unter 20 Minuten, weil die Folge, das Bieterfenster und ein Ladestopp unterwegs auch Zeit brauchen. Die Wunschzeit
 * der Etappe k wächst von start mit grow je Ankunft bis wish (der Schwierigkeitsgrad wächst weiter, wie am 29.11.2026
 * gewünscht, nur in Minuten statt in Kilometern); die Gebote streuen um sie (log-normal, sigma; pull gleicht aus, dass
 * es weiter weg mehr Orte gibt). Die Bieter, die schnell den nächsten Brunnen wollen (MIX.kurz), nehmen die Orte bis
 * kurz Sekunden über dem unteren Rand, die den Stream lang machen wollen (MIX.fern), die ab fern mal dem oberen.
 * Vorher (bis 18.12.2026) zählten Kartenkilometer, die Etappe wuchs auf 250 km, und jedes zwölfte Gebot wollte noch
 * 1,8-mal so weit: gemessen Fahrten bis 31 und 63 Minuten zu einem Ziel, bis 50 Minuten zwischen zwei Folgen. Liegt
 * kaum ein Ort im Fenster (eine Insel, ein ferner Startort), bieten die Bieter auch auf die rand Orte, die ihm am
 * nächsten liegen. Fähren zählen wie in bidKm mit ueber ihrer Kartenkilometer, in Sekunden der Autobahn (seaSecs je km).
 * Gemessen am 19.12.2026 (8 Streams zu 60 Minuten, zügig, mittel, gemütlich, mit Ladestopps): Runden im Median gut
 * 13 Minuten, die kürzeste knapp 10, die längste gut 20; erste Folge nach 3,7 bis 8,6 Minuten, im Mittel 6,5.
 */
export const TAKT = { min: 660, max: 960, start: 720, grow: 1.06, wish: 900, sigma: 0.22, pull: 2, kurz: 150, fern: 0.85, rand: 3, seaSecs: 1.04, round: 990, erste: 540, schluss: 240, pruef: 6, reserve: 120, vorlauf: 100 };
// Die Runde (round, schluss): Von einer Ankunft (oder dem Start) bis zum nächsten Brunnen sollen höchstens round
// Sekunden vergehen. Jedes Gebot nennt darum nur Orte, die in der Zeit, die der Runde noch bleibt (WorldNavi.budget),
// im Tempo des Navis erreichbar sind; das Fenster rückt mit der Runde näher (lo … hi). Bleiben weniger als schluss
// Sekunden, fällt der Zuschlag (Game.updateNavi) – ein Überbieten in letzter Minute ginge sich nicht mehr aus. Ohne
// dieses Budget begann jedes Gebot die Uhr von vorn: gemessen 19.12.2026 bis 40 Minuten zwischen zwei Folgen.

/** Wunschzeit der Etappe k (k ≥ 1: nach der k-ten Ankunft) in Sekunden Fahrt im Tempo des Navis. */
export function etappeSecs(k) {
  return Math.min(TAKT.wish, TAKT.start * Math.pow(TAKT.grow, Math.max(0, k - 1)));
}

/**
 * Fahrzeit zu einem Ort für die Bieter (Sekunden im Tempo des Navis, Fähren wie in bidKm): to = routeFrom(…).toPlace(Ort).
 * Die Karte rechnet ab dem Knoten des Abschnitts, auf dem der Wagen ist; die Fahrt selbst (trip.whatIf: der Rest des
 * Abschnitts, der Weg aus dem Ort, Rampen) braucht im Median gut 100 s mehr (gemessen 19.12.2026 an 1279 Geboten:
 * 43 bis 221 s, das 1,1- bis 1,4-fache) – das legt TAKT.vorlauf dazu.
 */
export function bidSecs(to) {
  return to.secs + TAKT.vorlauf + ETAPPEN.ueber * TAKT.seaSecs * Math.max(0, to.boden - to.drive);
}

/** Entfernung eines Orts für die Bieter (siehe ETAPPEN ueber): to = graph.js routeFrom(…).toPlace(Ort). */
export function bidKm(to) {
  return to.drive + ETAPPEN.ueber * (to.boden - to.drive);
}

/** Entfernung der Etappe k in Kartenkilometern – nur noch für den Umkreis des Neulands (ETAPPEN neuland). */
export function etappeKm(k) {
  const E = ETAPPEN;
  return Math.min(E.max, E.start * Math.pow(E.grow, Math.max(0, k - 1)));
}

/**
 * Anteile der vier Arten Bieter in der Etappe k: kurz und fern fest, flug (Übersee, siehe ETAPPEN) ab der Etappe
 * flug.ab – heim: der Wagen steht in Übersee, dann ab jeder Etappe flug.heim –, der Rest bietet um die Wunschzeit.
 */
export const MIX = { kurz: 0.2, fern: 0.1 };
export function etappeMix(k, heim = false) {
  const F = ETAPPEN.flug;
  const flug = heim ? F.heim : k >= F.ab ? F.share : 0;
  return { etappe: 1 - MIX.kurz - MIX.fern - flug, kurz: MIX.kurz, fern: MIX.fern, flug };
}

/**
 * Gewicht der Fahrzeit secs (bidSecs) um die Wunschzeit L, getrennt nach den drei Arten Bieter, die nach der Fahrzeit
 * bieten (siehe TAKT): { etappe, kurz, fern, flug: 0 }, je 0 … 1. Außerhalb des Fensters lo … hi (taktFenster) überall 0.
 */
export function distanceWeights(secs, L, out = { etappe: 0, kurz: 0, fern: 0, flug: 0 }, lo = TAKT.min, hi = TAKT.max) {
  const T = TAKT;
  out.etappe = out.kurz = out.fern = out.flug = 0;
  if (!(secs >= lo && secs <= hi)) return out;
  const x = Math.log(secs / L) / T.sigma;
  out.etappe = Math.exp(-0.5 * x * x) / Math.pow(secs / L, T.pull);
  out.kurz = secs <= lo + T.kurz ? 1 : 0;
  out.fern = secs >= T.fern * hi ? 1 : 0;
  return out;
}

/** Das Fenster der Gebote (Sekunden im Tempo des Navis), wenn der Runde noch budget Sekunden bleiben (TAKT round). */
export function taktFenster(budget = TAKT.round) {
  const hi = Math.min(TAKT.max, budget);
  return { lo: Math.min(TAKT.min, 0.55 * hi), hi };
}

/** Entfernung zweier Orte der Karte in Luftlinie (km). */
function luft(a, b) {
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Die erste Runde eines Streams – vom Start bis zum ersten Halt an einem Brunnen (oder dem ersten Vorbeirollen): Wer
 * neu ist, soll in seinen ersten Minuten erleben, worum es geht. Darum nennen die Gebote dort nur Orte in der Nähe:
 * from bis secs Sekunden Fahrt im Tempo des Navis, von dort, wo der Wagen gerade ist (trip.whatIf); nur wenn weniger
 * als min Orte in diesem Band liegen, die min, die ihm am nächsten liegen (zwei: neben dem aktuellen Ziel, auf das nie
 * geboten wird, bleibt so immer ein anderer Ort). Das gilt für jedes Gebot der Runde, auch für eins, das ein stehendes
 * Ziel wieder wegnimmt.
 * Unter ihnen entscheiden Bekanntheit und Neuheit wie sonst; die Entfernung zählt
 * nicht weiter, auch minKm nicht (sonst fiele Hanau heraus). Nie zur Wahl stehen der Ort, in dem die Fahrt begonnen
 * hat (ein Gebot auf Erlensee wäre von Erlensee aus eine Schleife von 16 km), und Orte, zu denen das Navi erst
 * „Bitte wenden“ sagen müsste: Der Weg aus dem Startort liegt fest, bevor das erste Gebot kommt, und die erste
 * Ansage eines Streams soll nach vorn zeigen. pool: so viele Orte, die laut Karte am nächsten liegen, werden dafür
 * durchgerechnet. Wie lange das Ziel danach stehen bleibt, regelt economy.js (OPENING_CALM); im Zielort selbst wartet
 * das nächste Gebot, bis der Wagen am Brunnen steht oder vorbeigerollt ist (Game.updateNavi).
 */
// (Ziel-Takt, der Eigentümer am 19.12.2026: „Das erste Ziel kann auch schneller erreicht werden.“ – „durchschnittlich
// in 7min“: seitdem nur Orte from bis secs Sekunden entfernt, vorher alle bis 270 s – das erste Ziel lag nach gut
// zwei Minuten; pool von 16 auf 40, damit genug Orte bis neun Minuten durchgerechnet werden)
export const OPENING = { from: 180, secs: 420, min: 2, pool: 40 };

/**
 * Fernziele, die Ausnahme vom Ziel-Takt. Der Eigentümer, 19.12.2026: „Um weite abgelegene Ziele erreichen zu können,
 * darf es Ausnahmen geben. Diese Ausnahmen sind mit hohen Geboten verbunden und werden besonders gefeiert und
 * angekündigt. Sehr weit entfernte Ziele soll es erst ab 30 besuchten Brunnen geben können und sehr selten bleiben.“ –
 * „30 besuchten Brunnen an verschiedenen Standorten“ (gezählt im Album über alle Streams, seine Wahl am selben Tag) –
 * „Bereits weit entfernte Brunnen, die bereits besucht wurden, soll es noch seltener als Ziel geben“.
 * brunnen: so viele Orte mit einer Folge im Album (und in diesem Stream) braucht es; secs: so weit (Sekunden Fahrt
 * laut Karte, bidSecs) liegt ein Fernziel, ohne Flug; chance: so oft wird ein gewöhnliches Gebot (nicht in der ersten
 * Runde, nicht in Chaos, Duell oder Großgebot) zum Fernziel, höchstens max-mal je Stream; gebot: so hoch
 * ist es mindestens (das Archiv: Kapstadt kostete 2017 im Chat 350 €, data-chat.js zehnerGross); besucht: Gewicht
 * eines Orts, dessen Brunnen schon im Album steht. Ein Fernziel bekommt sofort den Zuschlag (Game.zuschlag): Das hohe
 * Gebot kauft die ganze Fahrt, niemand überbietet es mehr.
 */
export const FERNZIEL = { brunnen: 30, secs: [1500, 3600], chance: 0.06, max: 1, gebot: [250, 300, 350, 400, 500], besucht: 0.1 };

// Kilometer, Anzeige und beide Uhren fragen oft im selben Schritt nach dem Restweg.
// Trip.plan() wechselt auch beim Umplanen im Stand das Objekt. Je Plan nur den letzten
// Stand merken, ohne alte Pläne festzuhalten. Die vier Leser geben nur Zahlen und Text zurück.
const RESTWEG = new WeakMap();
function restweg(trip) {
  const plan = trip.plan();
  let r = RESTWEG.get(plan);
  if (!r) {
    r = { s: trip.s, weg: trip.reach() };
    RESTWEG.set(plan, r);
  } else if (r.s !== trip.s) {
    r.weg = trip.reach();
    r.s = trip.s;
  }
  return r.weg;
}

export class WorldNavi {
  /**
   * @param {{trip: () => object}} world die Fahrt (trip.js). Sie wird bei jedem Zugriff neu erfragt: jede
   *   Fahrt hat ihre eigene, und die Welt legt sie erst nach Game.start an.
   */
  constructor(world) {
    this.world = world;
    // je Ort ein festes Ziel-Objekt (economy.pickTarget vergleicht Objekte): Name wie auf der Ortstafel, goal: das
    // Ziel selbst, der Hauptbrunnen des Orts („Frankoniabrunnen, Würzburg“, kit/layout.js goalName), dazu der Insider des
    // Orts (special: besondere Ankunft, note: Zeile unter dem Hinweis aufs neue Ziel)
    this.targets = places.map((p) => ({ place: p.i, name: p.name, goal: goalName(p), weight: 0, ...INSIDER_ORTE[p.key] }));
    this.list = [];
    this.screenOut = { bidder: '', bid: '', bar: '', wait: '' };
    this.reset();
  }

  /**
   * Neuer Stream. album: das Album früherer Streams (save.album) – der Chat weiß, wo Mini Adam schon BrunnenTV am
   * Navi-Ziel gemacht hat (siehe ETAPPEN frueher), über die ganze Reise (album.js episodesByPlace; Audit 11, Befund L1:
   * vorher aus der Liste, die nur die jüngsten ALBUM_MAX Folgen behält).
   */
  reset(album = null) {
    // (ein Album ohne Zusammenfassung – nur in Prüfständen, der Spielstand hat sie seit dem Laden – zählt seine Liste)
    const summe = album && album.ziele && typeof album.ziele === 'object';
    this.earlier = summe ? episodesByPlace(album, { ziele: true }) : new Map();
    if (!summe && album && Array.isArray(album.list)) for (const e of album.list) if (e && e.p && !e.w) this.earlier.set(e.p, (this.earlier.get(e.p) || 0) + 1);
    // die Orte mit einer Folge im Album, ob am Ziel oder unterwegs (für die Fernziele, FERNZIEL brunnen)
    this.albumOrte = new Set(album && album.orte && typeof album.orte === 'object' ? Object.keys(album.orte) : []);
    if (album && !album.orte && Array.isArray(album.list)) for (const e of album.list) if (e && e.p) this.albumOrte.add(e.p);
    this.fernN = 0; // Fernziele in diesem Stream
    this.haupt = null; // während eines Zwischenstopps (zwischenstopp.js): das eigentliche Ziel, zu dem es danach weitergeht
    this.bid = 0;
    // Ein Cent mehr (game/memes.js CENT_MEHR): derselbe Bieter bot für dasselbe Ziel noch einmal einen Cent mehr. Er
    // zählt zum Gebot (gebot), die Zehner der Auktion bleiben Zehner; das nächste Gebot legt auf bid auf
    this.cent = 0;
    this.bidder = '';
    this.target = null;
    // arrived: gerade führt kein Gebot (vor dem ersten Gebot des Streams und nach jeder Ankunft bis zum nächsten)
    this.arrived = true;
    this.reached = null; // das zuletzt erreichte Ziel, solange noch kein neues Gebot da ist
    this.stopping = null; // das Ziel, an dessen Brunnen der Wagen gerade zum Halt bremst
    this.missed = false; // am Brunnen des letzten Ziels vorbeigerollt, noch kein neues Gebot
    this.window = 0; // Sekunden, die das Bieterfenster nach einer Folge noch offen ist (Game.openWindow), sonst 0
    this.changes = 0;
    this.umgestellt = false; // das letzte Gebot löste ein anderes Ziel ab (FACTS umgestellt)
    this.mehr = 0; // so viel hat der Letzte draufgelegt, in Euro (FACTS zehner)
    this.wende = false;
    this.visits = new Map(); // Ortsindex → Gewichtsfaktor aus den Durchfahrten dieses Streams
    this.been = new Set(); // Orte, an deren Brunnen der Wagen in diesem Stream stand, und der Startort
    this.region = []; // Startort und erreichte Ziele dieses Streams der Reihe nach (für Neuland, siehe ETAPPEN)
    this.etappe = 0; // Ankünfte in diesem Stream: Etappe der Gebote (etappeKm)
    this.homeSet = false;
    this.listKey = '';
    // die erste Runde des Streams läuft noch (siehe OPENING): bis zum ersten Halt am Brunnen oder Vorbeirollen
    this.opening = true;
    this.vorab = null; // Orte, deren Routen vorrechnen() noch sucht
    // so viele Sekunden bleiben der Runde noch (TAKT round; Game.bidTargets setzt es vor jeder Wahl)
    this.budget = TAKT.round;
  }

  get trip() {
    return this.world.trip();
  }

  /**
   * Die Orte, auf die gerade geboten werden kann (für Game.bidTargets), mit frischen Gewichten. Gerechnet wird nur,
   * wenn der Wagen auf einer anderen Straße ist, sein Weg oder sein Ziel sich geändert hat oder ein Besuch dazukam
   * (eine Routensuche über die ganze Karte). Nicht zur Wahl steht ein Ort, durch den der Wagen auf seinem Weg ohnehin
   * gleich fährt: Das wäre ein geschenktes Ziel, und kurz vor dem Brunnen käme er nicht einmal mehr zum Stehen.
   */
  candidates() {
    const trip = this.trip;
    // (der Startort zählt als besucht: Dort beginnt der Stream, ein Gebot dorthin wäre kein neues Ziel)
    if (!this.homeSet && trip.home >= 0) {
      this.homeSet = true;
      this.been.add(trip.home);
      this.region.push(trip.home);
    }
    // (in der ersten Runde hängt die Wahl auch daran, wo der Wagen gerade ist – was er noch ohne Wenden erreicht: diese
    // Orte (near) sucht jedes Gebot frisch und stellt sie in den Schlüssel. ziel.js updateNavi fragt schon ein Bild vor dem
    // Gebot, und die Liste von dort gilt nur, wenn noch dieselben Orte nah sind: Ein paar Meter weiter kann einer mehr
    // als OPENING.secs entfernt sein)
    // (das Ziel gehört dazu: Wie viele Orte TAKT rand unten dazuholt, hängt daran, und ein neues Gebot ändert den schon
    // gebauten Weg nicht immer. Bis 22.12.2026 fehlte es hier: Von Rom lagen nur Mailand und Sirmione im Takt, nach dem
    // ersten Gebot galt die Liste von vorher weiter, und der Chat bot nur noch zwischen den beiden hin und her)
    const fenster = taktFenster(this.budget);
    const ahead = trip.cur.sections.filter((c) => c.kind === 'stadt' && !c.spotDone && c.s1 > trip.s).map((c) => c.place);
    // (liegt ein eingeplanter Ladepark hinter dem Wagen, führt schon der Weg dorthin über ein Wenden, und die erste
    // Runde fände keinen Ort: dann wählt sie nach der Entfernung wie jede andere – es gibt immer etwas zu bieten)
    // (die erste Runde bleibt auf der Straße, auch wenn sie mangels naher Orte nach der Entfernung wählt: keine
    // Überfahrt in den ersten Minuten eines Streams – overbid plant dann ebenso nur über Straßen)
    let near = this.opening ? this.nearby(trip, trip.distances(true), ahead) : null;
    if (near && near.size < OPENING.min) near = null;
    // (ohne nahe Orte zählen die Entfernungen und das genaue Budget: dort je Meter frisch)
    const erste = !this.opening ? '' : ':' + ahead + ':' + (near ? [...near.keys()].sort((a, b) => a - b) : 's' + trip.s.toFixed(0));
    const key = trip.state() + ':' + trip.version + ':' + (this.target ? this.target.place : '') + ':' + this.etappe + ':' + Math.round(fenster.hi / 30) + erste;
    if (key === this.listKey) return this.list;
    this.listKey = key;
    const list = (this.list = []);
    const L = etappeSecs(this.etappe);
    const D = near ? null : trip.distances(this.opening);
    // Wie viele Flüge braucht der nächste Ort mindestens (von Europa aus keinen, von Teneriffa aus einen)? Wer mehr
    // braucht, gehört den Bietern für Übersee (siehe ETAPPEN flug). In Übersee ist der Wagen, wenn zum Startort nur ein
    // Flug führt.
    let f0 = Infinity;
    const r = [];
    for (const t of this.targets) {
      if (ahead.includes(t.place) || this.been.has(t.place)) continue;
      const own = (1 + Math.log2(places[t.place].n)) * this.novelty(t.place) * this.vorliebe(t);
      if (!(own > 0)) continue;
      const to = D ? D.toPlace(t.place) : null;
      if (to && !isFinite(to.cost)) continue;
      if (to) f0 = Math.min(f0, to.flights);
      r.push({ t, own, to });
    }
    const heim = !!D && trip.home >= 0 && D.flights[stateOfNode(places[trip.home].node)] > 0;
    // Gewichte je Art Bieter (siehe ETAPPEN), dann je Art auf ihren Anteil normiert
    const rows = [];
    const sum = { etappe: 0, kurz: 0, fern: 0, flug: 0 };
    const mix = etappeMix(this.etappe, heim);
    const outside = [];
    for (const { t, own, to } of r) {
      if (near) {
        if (near.has(t.place)) rows.push({ t, own, d: null });
        continue;
      }
      let d;
      // (näher als minKm Kartenkilometer bietet niemand, auch wenn der Weg dorthin lang dauert)
      const secs = bidKm(to) >= ETAPPEN.minKm ? bidSecs(to) : NaN;
      if (to.flights === f0) d = distanceWeights(secs, L, {}, fenster.lo, fenster.hi);
      else {
        // Übersee: ein Flug mehr, und am Boden höchstens so weit, wie die fernen Bieter wollen – nur, wo die nächsten
        // Orte ohne Flug zu erreichen sind (f0 = 0). Wo jeder Ort einen Flug braucht (Kapstadt, Funchal, Jerewan …),
        // sind die nächsten schon die Flüge heim; „ein Flug mehr“ führte von dort nur weiter nach Übersee, über
        // Frankfurt nach Los Angeles oder Tokio (Durchsicht DA4, L5) – ihr Anteil geht an die übrigen Bieter
        d = distanceWeights(Infinity, L, {});
        d.flug = mix.flug > 0 && f0 === 0 && to.flights === 1 && secs >= fenster.lo && secs <= fenster.hi ? 1 : 0;
      }
      if (!(d.etappe > 0 || d.kurz > 0 || d.fern > 0 || d.flug > 0)) {
        // (wie weit außerhalb des Takts, für den Fall, dass kein Ort in ihm liegt – siehe TAKT rand)
        if (isFinite(secs)) outside.push({ t, own, flights: to.flights, off: secs < fenster.lo ? fenster.lo - secs : secs - fenster.hi });
        continue;
      }
      for (const k in sum) sum[k] += d[k] * own;
      rows.push({ t, own, d });
    }
    // Kaum ein Ort im Takt (eine Insel, ein ferner Startort wie Anaheim: dort liegen nur Los Angeles und seine
    // Nachbarn nah, alles andere weit über 20 Minuten): dazu die Orte, die ihm am nächsten liegen, bis TAKT.rand außer
    // dem aktuellen Ziel zur Wahl stehen (liegt auch das Ziel außerhalb, füllt es keinen dieser Plätze). Erst die, die so
    // wenige Flüge brauchen wie möglich: Kurz vor Kapstadt ist ohne Flug nur das Ziel selbst zu erreichen, und passte kein
    // Heimflug mehr in den Takt, blieb kein Ort zur Wahl. Dann bot der Chat immer auf Aachen, den ersten Ort der Karte
    // (pickBidTarget; Rüttel-Probe, 23.12.2026)
    const andere = rows.filter((x) => x.t !== this.target).length;
    if (!near && andere < 2) {
      const rand = outside.filter((o) => o.t !== this.target).sort((a, b) => a.flights - b.flights || a.off - b.off);
      for (const o of rand.slice(0, TAKT.rand - andere)) rows.push({ t: o.t, own: o.own, d: null });
    }
    let share = 0;
    for (const k in sum) if (sum[k] > 0) share += mix[k];
    for (const { t, own, d } of rows) {
      let w = own;
      if (d) {
        w = 0;
        for (const k in sum) if (sum[k] > 0) w += (mix[k] / share) * ((d[k] * own) / sum[k]);
      }
      t.weight = w;
      if (w > 0) list.push(t);
    }
    return list;
  }

  /**
   * Darf jetzt ein Fernziel kommen (FERNZIEL)? Nicht in der ersten Runde, höchstens max-mal je Stream, und erst, wenn
   * an brunnen verschiedenen Orten eine Folge im Album steht – die Ziele dieses Streams zählen mit.
   */
  fernFrei() {
    const F = FERNZIEL;
    return !this.opening && this.fernN < F.max && this.besuchteBrunnen() >= F.brunnen;
  }

  /**
   * An so vielen verschiedenen Orten lief schon eine Folge BrunnenTV: die im Album (alle Streams), dazu die Ziele dieses
   * Streams, die dort noch nicht stehen (der Startort zählt nicht: dort begann der Wagen nur).
   */
  besuchteBrunnen() {
    let n = this.albumOrte.size;
    for (const i of this.been) if (i !== this.trip.home && !this.albumOrte.has(places[i].key)) n++;
    return n;
  }

  /**
   * Ein Fernziel (FERNZIEL): ein Ort ohne Flug, secs weit entfernt (Karte, dann von der Fahrt selbst nachgerechnet),
   * nicht in diesem Stream besucht, gewichtet nach Bekanntheit und Neuheit – einer, dessen Brunnen schon im Album
   * steht, mit besucht. rnd: der Zufall (Math.random). null, wenn keiner passt.
   */
  fernZiel(rnd = Math.random) {
    const F = FERNZIEL;
    const trip = this.trip;
    const D = trip.distances(false);
    let f0 = Infinity;
    const pool = [];
    for (const t of this.targets) {
      if (t === this.target || this.been.has(t.place) || t.place === trip.home) continue;
      const to = D.toPlace(t.place);
      if (!to || !isFinite(to.cost)) continue;
      f0 = Math.min(f0, to.flights);
      pool.push({ t, to });
    }
    let sum = 0;
    const rows = [];
    for (const { t, to } of pool) {
      if (to.flights !== f0 || bidKm(to) < ETAPPEN.minKm) continue;
      const secs = bidSecs(to);
      if (!(secs >= F.secs[0] && secs <= F.secs[1])) continue;
      const w = (1 + Math.log2(places[t.place].n)) * this.novelty(t.place) * (this.albumOrte.has(places[t.place].key) ? F.besucht : 1);
      if (!(w > 0)) continue;
      sum += w;
      rows.push({ t, w });
    }
    // (die Karte schätzt die Fahrzeit nur: höchstens ein paar Kandidaten rechnet die Fahrt selbst nach)
    for (let k = 0; k < 6 && rows.length; k++) {
      let r = rnd() * sum;
      let i = 0;
      while (i < rows.length - 1 && r >= rows[i].w) r -= rows[i++].w;
      const { t, w } = rows[i];
      const secs = trip.whatIf(t.place).secs;
      if (secs >= F.secs[0] * 0.9 && secs <= F.secs[1] * 1.25) return { t, secs };
      rows.splice(i, 1);
      sum -= w;
    }
    return null;
  }

  /**
   * Neuheit eines Orts für die Bieter (siehe ETAPPEN): durchgefahren in diesem Stream, Neuland (weit genug weg von den
   * früheren Zielen dieses Streams und vom Startort) und die Folgen in früheren Streams.
   */
  novelty(place) {
    const E = ETAPPEN;
    let f = this.visits.get(place) ?? 1;
    const p = places[place];
    const R = Math.min(E.neuland.km[1], Math.max(E.neuland.km[0], E.neuland.part * etappeKm(this.etappe)));
    for (let i = 0; i < this.region.length - (this.opening ? this.region.length : 1); i++) {
      if (luft(places[this.region[i]], p) < R) {
        f *= E.neuland.factor;
        break;
      }
    }
    const n = this.earlier.get(p.key) || 0;
    if (n > 0) f *= Math.max(E.frueher.floor, Math.pow(E.frueher.factor, n));
    return f;
  }

  /** Was der Chat für das Ziel t übrig hat (ETAPPEN vorliebe). Stand Mini Adam in Gifhorn schon am Brunnen, zählt es wie jedes. */
  vorliebe(t) {
    if (t.special === 'gifhorn' && this.albumOrte.has(places[t.place].key)) return 1;
    return ETAPPEN.vorliebe[t.special] ?? 1;
  }

  /** Die Orte, zu denen eine Straße führt, nach Fahrzeit laut Karte (D, ahead wie in nearby). */
  pool(trip, D, ahead) {
    const pool = [];
    for (const t of this.targets) {
      const secs = D.toPlace(t.place).secs;
      if (isFinite(secs) && t.place !== trip.home && !ahead.includes(t.place)) pool.push({ place: t.place, secs });
    }
    return pool.sort((a, b) => a.secs - b.secs);
  }

  /**
   * Vor dem ersten Gebot, je Bild ein Ort (Game.updateNavi): Die Route zu jedem der nächsten Orte ist eine Suche über die
   * ganze Karte, und trip.whatIf merkt sie sich. Sonst suchte das Bild des ersten Gebots alle auf einmal (24.12.2026,
   * auf dem Laptop des Besitzers 42 bis 67 ms); an der Wahl ändert es nichts.
   */
  vorrechnen() {
    const trip = this.trip;
    if (!this.vorab) this.vorab = this.pool(trip, trip.distances(true), []).slice(0, OPENING.pool);
    const next = this.vorab.shift();
    if (next) trip.whatIf(next.place, true);
  }

  /**
   * Die Orte, die in der ersten Runde zur Wahl stehen (siehe OPENING): Ortsindex → Sekunden Fahrt im Tempo des Navis.
   * D: Entfernungen laut Karte von hier (für die Vorauswahl), ahead: Orte, durch die der Wagen ohnehin gleich fährt.
   */
  nearby(trip, D, ahead) {
    const O = OPENING;
    const pool = this.pool(trip, D, ahead);
    const rows = [];
    // (liegen zu viele der nächsten hinter dem Wagen, geht die Suche weiter, bis min Orte gefunden sind – außer mit
    // eingeplantem Ladestopp: führt der Weg zu ihm über ein Wenden, wendet er zu jedem Ort, und die Suche liefe für
    // jedes Gebot über die ganze Karte)
    const scan = trip.stop >= 0 || trip.post >= 0 ? O.pool : pool.length;
    for (let i = 0; i < Math.min(pool.length, scan) && (i < O.pool || rows.length < O.min); i++) {
      const r = trip.whatIf(pool[i].place, true);
      if (isFinite(r.secs) && !r.wende) rows.push({ place: pool[i].place, secs: r.secs, km: r.km });
    }
    // (im Band from … secs; liegen dort weniger als min Orte, die min, die ihm am nächsten liegen)
    const top = Math.min(O.secs, this.budget);
    const off = (r) => (r.secs < O.from ? O.from - r.secs : Math.max(0, r.secs - top));
    rows.sort((a, b) => off(a) - off(b) || a.secs - b.secs);
    const near = new Map();
    rows.forEach((r, i) => {
      if (off(r) === 0 || i < O.min) near.set(r.place, r.secs);
    });
    // Nur beim ersten Gebot. Eine fest gebaute Abfahrt kann auch am zweiten Knoten einen
    // großen Umweg erzwingen. Den ganzen Weg ohne die Sperre gegenrechnen, aber niemals
    // die gebaute Straße ändern. Wie bisher auf zwei Ziele auffüllen, solange die Zeit reicht.
    if (this.opening && !this.changes && !this.target && trip.stop < 0 && trip.post < 0 && rows.length > O.min) {
      const zeit = Math.min(this.budget, TAKT.erste);
      const direkt = new Map();
      let umweg = false;
      for (const r of rows) {
        if (!near.has(r.place) && (!umweg || direkt.size >= O.min)) break;
        const kurz = trip.freierStart(r.place);
        if (r.km >= 1.5 * kurz.km && r.km > kurz.km + 8) umweg = true;
        else if (r.secs <= zeit) direkt.set(r.place, r.secs);
      }
      if (umweg && direkt.size >= O.min) return direkt;
    }
    return near;
  }

  /**
   * Ein Zuschauer überbietet: Gebot + increment, die Fahrt plant zum Ort des Ziels – in der ersten Runde nur über
   * Straßen (wie nearby rechnet), danach so, wie das Navi am günstigsten fährt, auch über Fähre, Autozug, Eurotunnel
   * und Luftfracht (siehe ETAPPEN). Geboten wird in Zehnern (economy.js: jeder Schritt ein Vielfaches von 10 €, das
   * erste Gebot einer Runde 10 €).
   */
  overbid(s, bidder, increment = 10, target) {
    this.bid = Math.round((this.bid + increment) * 100) / 100;
    this.mehr = increment;
    this.cent = 0;
    this.changes++;
    this.umgestellt = !!this.target;
    this.target = target;
    this.bidder = bidder;
    this.arrived = false;
    this.reached = null;
    this.missed = false;
    const trip = this.trip;
    trip.setTarget(target.place, this.opening);
    // „Bitte wenden“ gibt es nur, wenn die Fahrt wirklich zurückführt: über die nächste Ausfahrt und ihre Rampen
    const g = trip.guidance();
    this.wende = !!(g.then && g.then.wende);
    return target;
  }

  /**
   * Zwischenstopp (zwischenstopp.js, ziel.js zwischenWahl): Das Navi steuert den Brunnen t an, ohne Gebot; das Ziel
   * der Runde merkt es sich (haupt) und steuert es danach wieder an (weiterZumZiel).
   */
  zwischenZiel(t) {
    this.haupt = this.target;
    this.zielSetzen(t, this.haupt);
  }

  /** Nach dem Zwischenstopp (oder wenn er verpasst ist): wieder zum Ziel der Runde. Liefert es (oder null). */
  weiterZumZiel() {
    const t = this.haupt;
    this.haupt = null;
    if (t) this.zielSetzen(t);
    return t;
  }

  /** Der Wagen steht am Brunnen des Zwischenstopps: besucht, aber die Runde läuft weiter (keine neue Etappe). */
  zwischenAn() {
    const t = this.stopping;
    this.stopping = null;
    this.been.add(t.place);
    if (!this.region.includes(t.place)) this.region.push(t.place);
    this.listKey = '';
    return t;
  }

  zielSetzen(t, danach = null) {
    this.target = t;
    this.arrived = false;
    this.reached = null;
    this.missed = false;
    this.trip.setTarget(t.place, this.opening, danach ? danach.place : -1);
    const g = this.trip.guidance();
    this.wende = !!(g.then && g.then.wende);
  }

  /**
   * Will das Navi jetzt wenden? Die Ansage nennt als Nächstes eine Ausfahrt, hinter der die Route dieselbe Straße
   * zurückfährt (wie wende beim Gebot, aber vom Stand jetzt). wende gilt für den Hinweis „Bitte wenden“ gleich nach dem
   * Gebot; für das Stichwort [wende] der Chatzeilen (ereignisse.js FACTS) zählt dieser Stand. (Code-Audit 11 R55-X1,
   * 20.12.2026: Das Stichwort fragte wende – nach der Wende über Würzburg blieb es bis zur Ankunft in Aschaffenburg
   * wahr, 72 Reisekilometer lang, und der Chat fragte „Navi will wenden?“, während das Navi geradeaus führte.)
   */
  wendetNoch() {
    const trip = this.target ? this.trip : null;
    if (!trip) return false;
    const g = trip.guidance();
    return g.type === 'exit' && !!(g.then && g.then.wende);
  }

  /**
   * Die Fahrt meldet den Zielpunkt am Brunnenplatz: Der Wagen bremst jetzt zum Halt am Brunnen (stopping). Angekommen
   * ist er erst, wenn er dort steht (arrive) – rollt er vorbei, war es keine Ankunft (miss).
   */
  stop(place) {
    this.stopping = this.targets[place];
    this.target = null;
    this.wende = false;
  }

  /** Der Wagen steht am Brunnen des Ziels: Die Runde ist vorbei. Liefert das erreichte Ziel. */
  arrive() {
    const t = this.stopping;
    this.stopping = null;
    this.been.add(t.place);
    if (!this.region.includes(t.place)) this.region.push(t.place);
    this.etappe++;
    this.listKey = '';
    this.arrived = true;
    this.reached = t;
    this.opening = false;
    return t;
  }

  /**
   * Am Brunnen vorbeigerollt: Das Ziel wechselte erst im letzten Moment wieder hierher (etwa mitten im Bieterduell),
   * zum Anhalten war der Wagen zu schnell. Keine Ankunft – die Runde läuft mit dem nächsten Gebot weiter.
   */
  miss() {
    this.visit(this.stopping.place);
    this.stopping = null;
    this.missed = true;
    this.opening = false;
  }

  /** Der Wagen fuhr durch einen Ort (oder rollte an seinem Brunnen vorbei): Er wird seltener geboten (ETAPPEN passed). */
  visit(place, factor = ETAPPEN.passed) {
    this.visits.set(place, (this.visits.get(place) ?? 1) * factor);
    this.listKey = '';
  }

  /** Reisekilometer bis zum Ziel (Infinity ohne Ziel). */
  get km() {
    return this.target ? restweg(this.trip).km : Infinity;
  }

  /**
   * Entfernung zum Ziel in Worten, genau wie auf dem Kärtchen im Auto und in der Ansage (fmtDistance: Reisekilometer,
   * und Meter, sobald bis zum Brunnen nur noch echte Straße liegt). Ohne Ziel und Halt (am Brunnen eines Zwischenstopps
   * plant die Fahrt noch zu ihm, nicht zum Ziel der Runde) keine: ''.
   */
  get distance() {
    return this.stopping ? fmtRoad(0) : this.target ? fmtDistance(restweg(this.trip)) : '';
  }

  /**
   * Echte Sekunden bis zum Ziel im Tempo, das das Navi annimmt (für die Pause bis zum nächsten Gebot, siehe
   * economy.js – die Bieter warten in echter Zeit, nicht in der Reisezeit der Uhr).
   */
  driveSecs() {
    return this.target ? restweg(this.trip).secs : 0;
  }

  /**
   * Steht eine Überfahrt schon fest (trip.js transitLocked: der Wagen ist auf dem Weg zu ihrem Terminal oder schon
   * darauf)? Dann ruhen Gebote und Glücksrad, bis er drüben ist: Ein neues Ziel führte jetzt über sie, wohin es auch
   * wollte (Durchsicht DA4, L1).
   */
  get crossingLocked() {
    return !!this.trip.transitLocked();
  }

  /**
   * Dieselbe Fahrt in Sekunden der Uhr des Spiels (Reisezeit): so rechnet das Navi die Ankunft (navview.js „Ankunft“),
   * so zählt die Wette aufs Navi-Ziel (wetten.js).
   */
  clockSecs() {
    return this.target ? restweg(this.trip).clock : 0;
  }

  /** Sekunden bis zum Zielpunkt bei diesem Tempo – nur im Zielort, auf den letzten Metern (sonst Infinity). */
  eta(speed) {
    const g = this.target ? this.trip.guidance() : null;
    return g && g.type === 'arrive' ? g.dist / Math.max(speed, 8) : Infinity;
  }

  /** Fährt der Wagen schon durch den Zielort, den Brunnen voraus? (Ein Gebot nimmt dann das BrunnenTV weg.) */
  get inTown() {
    const trip = this.trip;
    const sec = trip.section;
    return !!this.target && sec.kind === 'stadt' && sec.place === trip.target && !sec.spotDone;
  }

  /**
   * Das Ziel, das HUD-Zeile, Pause-Karte und roter Balken nennen: das Ziel der Runde – auch noch auf den letzten
   * Metern vom Zielpunkt bis zum Halt. Erreicht ist es für die Bieter erst, wenn der Wagen am Brunnen steht. Am Brunnen
   * eines Zwischenstopps (zwischenAn bis weiterZumZiel: Halt und Folge) bleibt es das Ziel der Runde, haupt (Code-Audit
   * 11 R30-W1: dort stand „Wohin geht die Reise? Gleich kommt das erste Gebot …“, Pause-Karte „noch offen“).
   */
  get shown() {
    return this.target || this.stopping || this.haupt;
  }

  /** Das führende Gebot, wie es angesagt wird: mit dem Cent mehr, falls jemand ihn draufgelegt hat. */
  get gebot() {
    return Math.round((this.bid + this.cent) * 100) / 100;
  }

  /**
   * Das führende Gebot in Worten, wie es überall steht – HUD-Zeile, roter Balken des Mittelbildschirms, Hinweis der
   * Auktion, Zuschlag: ganze Euro, nach einem Cent mehr mit Cent („1.250,01 €“). (Audit 11 R15-H1, 19.12.2026: Die
   * HUD-Zeile rechnete mit bid allein und zeigte „Gebot 1.250 €“, während Mittelbildschirm und Toast „1.250,01 €“
   * nannten.)
   */
  get gebotText() {
    return fmtEuro(this.gebot, this.cent ? 2 : 0);
  }

  /** Das Navi-Ziel in Worten (Pause-Karte): der Brunnen und sein Ort. */
  get label() {
    const t = this.shown;
    if (t) return t.goal;
    return this.reached ? this.reached.goal + ' (erreicht)' : 'noch offen';
  }

  /**
   * Die Zeile oben im HUD ohne Ziel: vor dem ersten Gebot, zwischen Ankunft und nächstem Gebot und nach einer
   * verpassten Ankunft.
   */
  get waitLine() {
    if (this.reached && this.window > 0) return `📍 Ziel erreicht: ${this.reached.goal} – Gebote noch ${this.window} s …`;
    if (this.reached) return `📍 Ziel erreicht: ${this.reached.goal} – warte auf das nächste Gebot …`;
    return this.missed ? '📍 Am Brunnen vorbeigerollt – gleich kommt das nächste Gebot …' : '📍 Wohin geht die Reise? Gleich kommt das erste Gebot …';
  }

  /**
   * Für den Mittelbildschirm (st.navi → st.nav, src/map/navview.js): Bieter und Gebot (ganze Euro) im roten Balken;
   * ohne Gebot der Text des Balkens (bar) und die Zeile im Kärtchen (wait). Weg, Kilometer und Ankunft zeigt das Navi
   * aus der Fahrt.
   */
  screen() {
    const S = this.screenOut;
    S.bidder = this.shown ? this.bidder : '';
    S.bid = this.shown ? this.gebotText : '';
    // (das Navi selbst meldet „Ziel erreicht“ schon am Zielpunkt, wie jedes Navi – darum gilt das Kärtchen ab dort)
    const r = this.stopping || this.reached;
    S.bar = r ? (this.window > 0 ? `📡 Neue Runde: noch ${this.window} s für Gebote` : '📡 Neue Runde: Gebote ab 10 €') : this.missed ? '📡 Der Chat bietet weiter …' : '📡 Der Chat bietet: Gebote ab 10 €';
    // (am Brunnen eines Zwischenstopps – zwischenAn bis weiterZumZiel – wie die Navi-Zeile das Ziel der Runde, ohne
    // Entfernung: Code-Audit 11 R35-N2, das Kärtchen sagte dort „⏳ Gleich kommt das erste Gebot …“, R30-W1 hatte nur
    // HUD-Zeile, Pause-Karte und Balken umgestellt)
    S.wait = r ? '⛲ Ziel erreicht: ' + r.goal : this.haupt ? '⛲ ' + this.haupt.goal : this.missed ? '⏳ Vorbeigerollt – gleich kommt das nächste Gebot …' : '⏳ Gleich kommt das erste Gebot …';
    return S;
  }
}
