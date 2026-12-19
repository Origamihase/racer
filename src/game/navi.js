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
 * - Etappe: Nach der ersten Runde (OPENING, nur nahe Orte) wächst mit jeder Ankunft die Entfernung, auf die der Chat
 *   bietet – die Etappe k (k = 1 nach der ersten Ankunft) zielt auf start · grow^(k − 1) Kartenkilometer über Straßen,
 *   höchstens max: 35, 49, 69, 96, 134, 188, dann 250 km. Erst schnelle Erfolge, später lange Fahrten mit
 *   Ladestopp (ein voller Akku reicht gut 20 Minuten Stream, data.js AKKU_TEMPO) – so wächst der Schwierigkeitsgrad.
 *   Die Gebote verteilen sich um diese Entfernung (log-normal, Streuung sigma; pull gleicht aus, dass es weiter weg
 *   mehr Orte gibt, sonst läge fast jedes Ziel am fernen Rand). Dazu zwei Arten Bieter, die es in jedem Chat gibt:
 *   mix.kurz will schnell den nächsten Brunnen (kurzKm von hier; in der ersten Etappe gut jedes fünfte Gebot, mit
 *   jeder Etappe weniger: etappeMix), mix.fern will den Stream lang machen (fernX mal die Etappe). Die Anteile gelten für die Gebote, egal wie viele Orte in jedem Bereich liegen (je Bereich normiert);
 *   gibt es in einem keinen Ort, teilen sich die anderen seinen Anteil. Näher als minKm bietet niemand.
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
 *   der Weg dorthin (zum Flughafen und vom Flughafen zum Ort, gezählt wie oben) höchstens fernX mal die Etappe lang ist.
 *   Wo kein Ort ohne Flug zu erreichen ist (Kapstadt, Funchal, Jerewan, Santo Domingo Este, São Vicente), sind schon die
 *   nächsten Orte die Flüge heim: Dort gibt es diese Art nicht. Solange eine Überfahrt schon feststeht (der Wagen ist
 *   auf dem Weg zu ihrem Terminal), ruhen die Gebote (crossingLocked).
 * Nie zur Wahl steht das aktuelle Ziel (economy.pickTarget). Gemessen mit tools/zielwahl-test.mjs (simulierte Streams,
 * Grenzen dort); die Regeln der Überfahrten prüft tools/ueberfahrten-test.mjs.
 */
export const ETAPPEN = {
  start: 35, grow: 1.4, max: 250, sigma: 0.38, pull: 2,
  mix: { kurz: [0.22, 0.75, 0.04], fern: 0.08 }, kurzKm: [15, 45], fernX: 1.8,
  minKm: 12,
  passed: 0.5,
  neuland: { km: [20, 40], part: 0.6, factor: 0.1 },
  frueher: { factor: 0.45, floor: 0.25 },
  ueber: 0.25,
  flug: { ab: 2, share: 0.05, heim: 0.35 },
};

/** Entfernung eines Orts für die Bieter (siehe ETAPPEN ueber): to = graph.js routeFrom(…).toPlace(Ort). */
export function bidKm(to) {
  return to.drive + ETAPPEN.ueber * (to.boden - to.drive);
}

/** Wunschentfernung der Etappe k (k ≥ 1: nach der k-ten Ankunft) in Kartenkilometern. */
export function etappeKm(k) {
  const E = ETAPPEN;
  return Math.min(E.max, E.start * Math.pow(E.grow, Math.max(0, k - 1)));
}

/**
 * Anteile der vier Arten Bieter in der Etappe k: kurz = [Anteil in Etappe 1, Faktor je weitere Etappe, mindestens],
 * fern fest, flug (Übersee, siehe ETAPPEN) ab der Etappe flug.ab – heim: der Wagen steht in Übersee, dann ab jeder
 * Etappe flug.heim –, der Rest bietet um die Wunschentfernung der Etappe.
 */
export function etappeMix(k, heim = false) {
  const M = ETAPPEN.mix;
  const F = ETAPPEN.flug;
  const kurz = Math.max(M.kurz[2], M.kurz[0] * Math.pow(M.kurz[1], Math.max(0, k - 1)));
  const flug = heim ? F.heim : k >= F.ab ? F.share : 0;
  return { etappe: 1 - kurz - M.fern - flug, kurz, fern: M.fern, flug };
}

/**
 * Gewicht der Entfernung km (Kartenkilometer auf Straßen) um die Wunschentfernung L, getrennt nach den drei Arten
 * Bieter, die nach der Entfernung bieten (siehe ETAPPEN): { etappe, kurz, fern, flug: 0 }, je 0 … 1. Unter minKm (und
 * ohne Weg) überall 0.
 */
export function distanceWeights(km, L, out = { etappe: 0, kurz: 0, fern: 0, flug: 0 }) {
  const E = ETAPPEN;
  out.etappe = out.kurz = out.fern = out.flug = 0;
  if (!(km >= E.minKm) || !isFinite(km)) return out;
  const bell = (c) => {
    const x = Math.log(km / c) / E.sigma;
    return Math.exp(-0.5 * x * x) / Math.pow(km / c, E.pull);
  };
  out.etappe = bell(L);
  out.kurz = km >= E.kurzKm[0] && km <= E.kurzKm[1] ? 1 : 0;
  out.fern = bell(L * E.fernX);
  return out;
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
 * höchstens secs Sekunden Fahrt im Tempo des Navis, von dort, wo der Wagen gerade ist (trip.whatIf – vom Start in
 * Erlensee sind das Hanau 2:22, Bad Vilbel 2:45, Frankfurt am Main 3:54, Eschborn 3:58 und Offenbach am Main 4:21);
 * nur wenn weniger als min Orte so nah liegen, die min nächsten (zwei: neben dem aktuellen Ziel, auf das nie geboten
 * wird, bleibt so immer ein anderer Ort). Das gilt für jedes Gebot der Runde, auch für eins, das ein stehendes Ziel
 * wieder wegnimmt (tools/journey-test.mjs, 300 erste Runden je Fahrer: mit min 4 lagen 33 bis 47 % dieser Ziele
 * weiter als secs entfernt, bis 363 s, mit min 2 sind es 24 bis 32 %, bis 345 s).
 * Unter ihnen entscheiden Bekanntheit und Neuheit wie sonst; die Entfernung zählt
 * nicht weiter, auch minKm nicht (sonst fiele Hanau heraus). Nie zur Wahl stehen der Ort, in dem die Fahrt begonnen
 * hat (ein Gebot auf Erlensee wäre von Erlensee aus eine Schleife von 16 km), und Orte, zu denen das Navi erst
 * „Bitte wenden“ sagen müsste: Der Weg aus dem Startort liegt fest, bevor das erste Gebot kommt, und die erste
 * Ansage eines Streams soll nach vorn zeigen. pool: so viele Orte, die laut Karte am nächsten liegen, werden dafür
 * durchgerechnet. Wie lange das Ziel danach stehen bleibt, regelt economy.js (OPENING_CALM); im Zielort selbst wartet
 * das nächste Gebot, bis der Wagen am Brunnen steht oder vorbeigerollt ist (Game.updateNavi).
 */
export const OPENING = { secs: 270, min: 2, pool: 16 };

export class WorldNavi {
  /**
   * @param {{trip: () => object}} world die Fahrt (trip.js). Sie wird bei jedem Zugriff neu erfragt: jede
   *   Fahrt hat ihre eigene, und die Welt legt sie erst nach Game.start an.
   */
  constructor(world) {
    this.world = world;
    // je Ort ein festes Ziel-Objekt (economy.pickTarget vergleicht Objekte): Name wie auf der Ortstafel, goal: das
    // Ziel selbst, der Hauptbrunnen des Orts („Marktbrunnen, Würzburg“, kit/layout.js goalName), dazu der Insider des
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
    this.wende = false;
    this.visits = new Map(); // Ortsindex → Gewichtsfaktor aus den Durchfahrten dieses Streams
    this.been = new Set(); // Orte, an deren Brunnen der Wagen in diesem Stream stand, und der Startort
    this.region = []; // Startort und erreichte Ziele dieses Streams der Reihe nach (für Neuland, siehe ETAPPEN)
    this.etappe = 0; // Ankünfte in diesem Stream: Etappe der Gebote (etappeKm)
    this.homeSet = false;
    this.listKey = '';
    // die erste Runde des Streams läuft noch (siehe OPENING): bis zum ersten Halt am Brunnen oder Vorbeirollen
    this.opening = true;
  }

  get trip() {
    return this.world.trip();
  }

  /**
   * Die Orte, auf die gerade geboten werden kann (für Game.bidTargets), mit frischen Gewichten. Gerechnet wird nur,
   * wenn der Wagen auf einer anderen Straße ist, sein Weg sich geändert hat oder ein Besuch dazukam (eine Routensuche
   * über die ganze Karte). Nicht zur Wahl steht ein Ort, durch den der Wagen auf seinem Weg ohnehin gleich fährt:
   * Das wäre ein geschenktes Ziel, und kurz vor dem Brunnen käme er nicht einmal mehr zum Stehen.
   */
  candidates() {
    const trip = this.trip;
    // (der Startort zählt als besucht: Dort beginnt der Stream, ein Gebot dorthin wäre kein neues Ziel)
    if (!this.homeSet && trip.home >= 0) {
      this.homeSet = true;
      this.been.add(trip.home);
      this.region.push(trip.home);
    }
    // (in der ersten Runde hängt die Wahl auch daran, wo der Wagen gerade ist – was er noch ohne Wenden erreicht:
    // dort je Gebot frisch, das kostet etwa eine Millisekunde)
    const key = trip.state() + ':' + trip.version + ':' + this.etappe + (this.opening ? ':' + trip.s.toFixed(0) : '');
    if (key === this.listKey) return this.list;
    this.listKey = key;
    const list = (this.list = []);
    const ahead = trip.cur.sections.filter((c) => c.kind === 'stadt' && !c.spotDone && c.s1 > trip.s).map((c) => c.place);
    // (liegt ein eingeplanter Ladepark hinter dem Wagen, führt schon der Weg dorthin über ein Wenden, und die erste
    // Runde fände keinen Ort: dann wählt sie nach der Entfernung wie jede andere – es gibt immer etwas zu bieten)
    // (die erste Runde bleibt auf der Straße, auch wenn sie mangels naher Orte nach der Entfernung wählt: keine
    // Überfahrt in den ersten Minuten eines Streams – overbid plant dann ebenso nur über Straßen)
    let near = this.opening ? this.nearby(trip, trip.distances(true), ahead) : null;
    if (near && near.size < OPENING.min) near = null;
    const L = etappeKm(this.etappe);
    const D = near ? null : trip.distances(this.opening);
    // Wie viele Flüge braucht der nächste Ort mindestens (von Europa aus keinen, von Teneriffa aus einen)? Wer mehr
    // braucht, gehört den Bietern für Übersee (siehe ETAPPEN flug). In Übersee ist der Wagen, wenn zum Startort nur ein
    // Flug führt.
    let f0 = Infinity;
    const r = [];
    for (const t of this.targets) {
      if (ahead.includes(t.place) || this.been.has(t.place)) continue;
      // Siegen wird oft geboten und setzt sich fast nie durch (ein Viertel des Gewichts, dafür der Siegen-Gag)
      // (… und Trier, 2021 zweimal angesteuert und nie erreicht, etwas weniger)
      const own = (1 + Math.log2(places[t.place].n)) * this.novelty(t.place) * (t.special === 'siegen' ? 0.25 : t.special === 'trier' ? 0.4 : 1);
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
    for (const { t, own, to } of r) {
      if (near) {
        if (near.has(t.place)) rows.push({ t, own, d: null });
        continue;
      }
      let d;
      const km = bidKm(to);
      if (to.flights === f0) d = distanceWeights(km, L, {});
      else {
        // Übersee: ein Flug mehr, und am Boden höchstens so weit, wie die fernen Bieter wollen – nur, wo die nächsten
        // Orte ohne Flug zu erreichen sind (f0 = 0). Wo jeder Ort einen Flug braucht (Kapstadt, Funchal, Jerewan …),
        // sind die nächsten schon die Flüge heim; „ein Flug mehr“ führte von dort nur weiter nach Übersee, über
        // Frankfurt nach Los Angeles oder Tokio (Durchsicht DA4, L5) – ihr Anteil geht an die übrigen Bieter
        d = distanceWeights(Infinity, L, {});
        d.flug = mix.flug > 0 && f0 === 0 && to.flights === 1 && km <= ETAPPEN.fernX * L ? 1 : 0;
      }
      if (!(d.etappe > 0 || d.kurz > 0 || d.fern > 0 || d.flug > 0)) continue;
      for (const k in sum) sum[k] += d[k] * own;
      rows.push({ t, own, d });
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

  /**
   * Die Orte, die in der ersten Runde zur Wahl stehen (siehe OPENING): Ortsindex → Sekunden Fahrt im Tempo des Navis.
   * D: Entfernungen laut Karte von hier (für die Vorauswahl), ahead: Orte, durch die der Wagen ohnehin gleich fährt.
   */
  nearby(trip, D, ahead) {
    const O = OPENING;
    const pool = [];
    for (const t of this.targets) {
      const secs = D.toPlace(t.place).secs;
      if (isFinite(secs) && t.place !== trip.home && !ahead.includes(t.place)) pool.push({ place: t.place, secs });
    }
    pool.sort((a, b) => a.secs - b.secs);
    const rows = [];
    // (liegen zu viele der nächsten hinter dem Wagen, geht die Suche weiter, bis min Orte gefunden sind – außer mit
    // eingeplantem Ladestopp: führt der Weg zu ihm über ein Wenden, wendet er zu jedem Ort, und die Suche liefe für
    // jedes Gebot über die ganze Karte)
    const scan = trip.stop >= 0 || trip.post >= 0 ? O.pool : pool.length;
    for (let i = 0; i < Math.min(pool.length, scan) && (i < O.pool || rows.length < O.min); i++) {
      const r = trip.whatIf(pool[i].place, true);
      if (isFinite(r.secs) && !r.wende) rows.push({ place: pool[i].place, secs: r.secs });
    }
    rows.sort((a, b) => a.secs - b.secs);
    const near = new Map();
    rows.forEach((r, i) => {
      if (r.secs <= O.secs || i < O.min) near.set(r.place, r.secs);
    });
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
    this.cent = 0;
    this.changes++;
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
    return this.target ? this.trip.reach().km : Infinity;
  }

  /**
   * Entfernung zum Ziel in Worten, genau wie auf dem Kärtchen im Auto und in der Ansage (fmtDistance: Reisekilometer,
   * und Meter, sobald bis zum Brunnen nur noch echte Straße liegt).
   */
  get distance() {
    return this.stopping ? fmtRoad(0) : fmtDistance(this.trip.reach());
  }

  /**
   * Echte Sekunden bis zum Ziel im Tempo, das das Navi annimmt (für die Pause bis zum nächsten Gebot, siehe
   * economy.js – die Bieter warten in echter Zeit, nicht in der Reisezeit der Uhr).
   */
  driveSecs() {
    return this.target ? this.trip.reach().secs : 0;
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
    return this.target ? this.trip.reach().clock : 0;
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
   * Metern vom Zielpunkt bis zum Halt. Erreicht ist es für die Bieter erst, wenn der Wagen am Brunnen steht.
   */
  get shown() {
    return this.target || this.stopping;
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
    S.wait = r ? '⛲ Ziel erreicht: ' + r.goal : this.missed ? '⏳ Vorbeigerollt – gleich kommt das nächste Gebot …' : '⏳ Gleich kommt das erste Gebot …';
    return S;
  }
}
